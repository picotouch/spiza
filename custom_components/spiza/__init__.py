"""„U šta si gleda?!“ (spiza): prodavaonice, artikli, putanje i liste za kupnju."""
from __future__ import annotations

import logging
import re
import smtplib
import time
from email.message import EmailMessage
from html import escape
from pathlib import Path

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.components.lovelace.resources import ResourceStorageCollection
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util
from homeassistant.util import slugify

DOMAIN = "spiza"

_LOGGER = logging.getLogger(__name__)

# JS kartica živi unutar komponente (HACS/Marketplace je ažurira zajedno s
# integracijom); poslužuje se na vlastitom URL-u i sama se registrira kao
# Lovelace resurs. Korisniku nije potreban /config/www ni ručni resurs.
CARD_FILE = Path(__file__).parent / "spiza-card.js"
CARD_URL = f"/{DOMAIN}/spiza-card.js"
# Stari URL-ovi iz prethodnih instalacija pod nazivom "kupovina" — pronađeni
# resursi se automatski prebacuju na novi URL.
_LEGACY_URLS = ("/local/kupovina-card", "/kupovina/kupovina-card.js")

_SMTP_SCHEMA = vol.Schema(
    {
        vol.Required("host"): str,
        vol.Required("port"): int,
        vol.Optional("username", default=""): str,
        vol.Optional("password", default=""): str,
        vol.Optional("sender"): str,
    }
)

CONFIG_SCHEMA = vol.Schema(
    {
        vol.Optional(DOMAIN): vol.Any(
            None,
            {
                vol.Optional("smtp"): _SMTP_SCHEMA,
                vol.Optional("emails"): {str: str},
                vol.Optional("notify"): {str: [str]},
            },
        )
    },
    extra=vol.ALLOW_EXTRA,
)

_FRESH = {"rev": 0, "stores": [], "items": [], "lists": []}


async def _async_setup_card(hass: HomeAssistant, version: str) -> None:
    """Servira JS karticu iz mape komponente i registrira je u Lovelace."""
    try:
        await hass.http.async_register_static_paths(
            [StaticPathConfig(CARD_URL, str(CARD_FILE), True)]
        )
    except RuntimeError:
        pass  # put je već registriran u ovoj HA sesiji

    url = f"{CARD_URL}?v={version}"
    try:
        resources = hass.data["lovelace"].resources
    except (KeyError, AttributeError):
        _LOGGER.warning(
            "Lovelace nije dostupan — karticu dodaj ručno kao JavaScript modul: %s", url
        )
        return
    if not isinstance(resources, ResourceStorageCollection):
        _LOGGER.info(
            "Resursi su u YAML načinu rada — dodaj u lovelace.yaml: url %s, type: module", url
        )
        return

    if not resources.loaded:
        await resources.async_load()
    for r in resources.async_items():
        if r["url"].startswith(CARD_URL) or r["url"].startswith(_LEGACY_URLS):
            await resources.async_update_item(
                r["id"], {"res_type": "module", "url": url}
            )
            return
    await resources.async_create_item({"res_type": "module", "url": url})


def _login_and_send(client, smtp_cfg: dict, mail: EmailMessage) -> None:
    if smtp_cfg.get("username"):
        client.login(smtp_cfg["username"], smtp_cfg.get("password", ""))
    client.send_message(mail)


def _html_body(title: str, message: str, colors: dict, sent: str = "Poslano") -> str:
    """Od teksta liste radi HTML s tablicom po prodavaonici."""
    blocks = []  # [zaglavlje, redci]
    for line in message.split("\n"):
        if not line.startswith("  "):
            blocks.append([line, []])
        elif blocks:
            done, qty, name = re.match(r"  (✓ )?(?:([\d.e+]+ \S+) )?(.*)", line).groups()
            blocks[-1][1].append(
                f'<tr><td style="padding:8px 4px;width:24px;font-size:20px">{"☑" if done else "☐"}</td>'
                f'<td style="padding:8px 4px">{escape(name)}</td>'
                f'<td style="padding:8px 4px;text-align:right;white-space:nowrap">{escape(qty or "")}</td></tr>'
            )

    parts = []
    for head, rows in blocks:
        if rows:
            color = next((c for n, c in colors.items() if c and (head == n or head.startswith(f"{n} — "))), "#03a9f4")
            parts.append(
                f'<h3 style="margin:20px 0 4px;padding-left:10px;border-left:6px solid {escape(color)}">{escape(head)}</h3>'
                f'<table style="width:100%;border-collapse:collapse">{"".join(rows)}</table>'
            )

    when = dt_util.now().strftime("%d.%m.%Y. %H:%M")
    return (
        '<html><body style="font-family:Arial,sans-serif;color:#212121;background:#ffffff">'
        f'<div style="max-width:480px;margin:0 auto;padding:12px"><h2 style="margin:0">{escape(title)}</h2>'
        f'<div style="color:#727272;font-size:13px">{escape(sent)} {when}</div>{"".join(parts)}</div></body></html>'
    )


async def _async_send_email(
    hass: HomeAssistant, smtp_cfg: dict, address: str, subject: str, body: str, html: str = ""
) -> None:
    """Pošalji poruku e-poštom (port 465 = SSL, 587 = STARTTLS)."""
    mail = EmailMessage()
    mail["From"] = smtp_cfg.get("sender") or smtp_cfg.get("username") or address
    mail["To"] = address
    mail["Subject"] = subject
    mail.set_content(body)

    if html:
        mail.add_alternative(html, subtype="html")

    def _send() -> None:
        host, port = smtp_cfg["host"], int(smtp_cfg["port"])
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=20) as client:
                _login_and_send(client, smtp_cfg, mail)
        else:
            with smtplib.SMTP(host, port, timeout=20) as client:
                if port == 587:
                    client.starttls()
                _login_and_send(client, smtp_cfg, mail)

    await hass.async_add_executor_job(_send)


def _user_notify_targets(hass: HomeAssistant, name: str, user_id, manual: dict) -> list[str]:
    """Nazivi uređaja (targeti servisa notify.mobile_app) povezanih s korisnikom."""
    name = name.lower()
    if name in manual:  # ručno preslikavanje iz configuration.yaml
        return list(manual[name])
    return [
        entry.data["device_name"]
        for entry in hass.config_entries.async_entries("mobile_app")
        if user_id and entry.data.get("user_id") == user_id and entry.data.get("device_name")
    ]


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    store = Store(hass, 1, DOMAIN)  # /config/.storage/spiza
    raw = await store.async_load()
    if raw is None:
        # Preseli podatke iz starije inačice integracije pod nazivom "kupovina".
        old = await Store(hass, 1, "kupovina").async_load()
        if isinstance(old, dict) and "stores" in old:
            raw = old
            await store.async_save(raw)
    data = raw if isinstance(raw, dict) and "stores" in raw else dict(_FRESH)

    cfg = config.get(DOMAIN) or {}
    smtp = cfg.get("smtp")
    emails = {k.lower(): v for k, v in (cfg.get("emails") or {}).items()}
    manual_notify = {k.lower(): v for k, v in (cfg.get("notify") or {}).items()}

    listeners = set()

    @websocket_api.websocket_command({vol.Required("type"): "spiza/subscribe"})
    @callback
    def ws_subscribe(hass, connection, msg):
        @callback
        def send():
            connection.send_message(websocket_api.event_message(msg["id"], data))

        listeners.add(send)
        connection.subscriptions[msg["id"]] = lambda: listeners.discard(send)
        connection.send_result(msg["id"])
        send()

    @websocket_api.websocket_command(
        {
            vol.Required("type"): "spiza/save",
            vol.Required("rev"): int,
            vol.Required("stores"): list,
            vol.Required("items"): list,
            vol.Required("lists"): list,
        }
    )
    @websocket_api.async_response
    async def ws_save(hass, connection, msg):
        # Netko drugi je u međuvremenu spremio: klijent ponavlja izmjenu.
        if msg["rev"] != data["rev"]:
            connection.send_error(msg["id"], "conflict", "Podaci su zastarjeli")
            return
        data.update(
            rev=data["rev"] + 1,
            stores=msg["stores"],
            items=msg["items"],
            lists=msg["lists"],
        )
        for send in list(listeners):
            send()
        await store.async_save(data)
        connection.send_result(msg["id"], {"rev": data["rev"]})

    @websocket_api.websocket_command({vol.Required("type"): "spiza/users"})
    @websocket_api.async_response
    async def ws_users(hass, connection, msg):
        people = [
            {
                "id": p.entity_id,
                "name": p.name,
                "phone": bool(_user_notify_targets(
                    hass, p.name, p.attributes.get("user_id"), manual_notify)),
            }
            for p in hass.states.async_all("person")
        ]
        people.sort(key=lambda p: p["name"].lower())
        connection.send_result(msg["id"], {"people": people, "email": bool(smtp)})

    @websocket_api.websocket_command(
        {vol.Required("type"): "spiza/set_hidden", vol.Required("hidden"): [str]}
    )
    @websocket_api.async_response
    async def ws_set_hidden(hass, connection, msg):
        data["hidden"] = msg["hidden"]
        for send in list(listeners):
            send()
        await store.async_save(data)
        connection.send_result(msg["id"])

    @websocket_api.websocket_command(
        {
            vol.Required("type"): "spiza/set_lang",
            vol.Required("name"): str,
            vol.Required("strings"): {str: str},
        }
    )
    @websocket_api.async_response
    async def ws_set_lang(hass, connection, msg):
        data["langs"] = {**data.get("langs", {}), msg["name"]: msg["strings"]}
        for send in list(listeners):
            send()
        await store.async_save(data)
        connection.send_result(msg["id"])

    @websocket_api.websocket_command(
        {
            vol.Required("type"): "spiza/send",
            vol.Required("title"): str,
            vol.Required("message"): str,
            vol.Required("recipients"): [str],
            vol.Optional("channels", default={}): {str: bool},
            vol.Optional("sent_label"): str,
        }
    )
    @websocket_api.async_response
    async def ws_send(hass, connection, msg):
        title, message = msg["title"], msg["message"]
        channels = msg["channels"]
        result = {"push": 0, "email": 0, "persistent": False, "errors": []}
        people = {p.entity_id: p for p in hass.states.async_all("person")}

        if channels.get("notify"):
            if hass.services.has_service("persistent_notification", "create"):
                await hass.services.async_call(
                    "persistent_notification",
                    "create",
                    {
                        "title": title,
                        "message": message,
                        "notification_id": f"spiza_{int(time.time())}",
                    },
                    blocking=True,
                )
                result["persistent"] = True
            else:
                result["errors"].append("Servis persistent_notification nije dostupan.")
            for person_id in msg["recipients"]:
                person = people.get(person_id)
                if person is None:
                    result["errors"].append("Nepoznata osoba.")
                    continue
                targets = _user_notify_targets(
                    hass, person.name, person.attributes.get("user_id"), manual_notify)
                for target in targets:
                    try:
                        service = slugify(target)
                        if not service.startswith("mobile_app_"):
                            service = f"mobile_app_{service}"
                        await hass.services.async_call(
                            "notify",
                            service,
                            {"title": title, "message": message},
                            blocking=True,
                        )
                        result["push"] += 1
                    except Exception as err:  # pylint: disable=broad-except
                        result["errors"].append(f"Push „{target}“: {err}")

        if channels.get("email"):
            if not smtp:
                result["errors"].append(
                    "E-pošta nije konfigurirana (smtp: u configuration.yaml)."
                )
            for person_id in msg["recipients"]:
                person = people.get(person_id)
                if person is None:
                    continue
                address = emails.get(person.name.lower())
                if not address:
                    result["errors"].append(
                        f"{person.name}: nema e-adrese u konfiguraciji (emails:)."
                    )
                    continue
                try:
                    colors = {s["name"]: s.get("color") for s in data["stores"]}
                    await _async_send_email(
                        hass, smtp, address, title, message,
                        _html_body(title, message, colors, msg.get("sent_label", "Poslano")),
                    )
                    result["email"] += 1
                except Exception as err:  # pylint: disable=broad-except
                    result["errors"].append(f"E-pošta {address}: {err}")

        connection.send_result(msg["id"], result)

    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_save)
    websocket_api.async_register_command(hass, ws_users)
    websocket_api.async_register_command(hass, ws_set_hidden)
    websocket_api.async_register_command(hass, ws_send)
    websocket_api.async_register_command(hass, ws_set_lang)

    integration = await async_get_integration(hass, DOMAIN)
    await _async_setup_card(hass, integration.version)
    return True
