/* „U šta si gleda?!“ (spiza) — kartica za liste za kupnju s prodavaonicama, lokacijama i putanjama.
 * Izgled prati temu HA: ha-card + ha-icon su jedine HA komponente koje se koriste,
 * sve ostalo su obični HTML elementi oblikovani HA CSS varijablama. */

const UNITS = ["kom", "pak", "kg", "dag", "g", "l", "dl", "ml", "vezica"];
const PALETTE = ["#d9480f", "#2b8a3e", "#1971c2", "#7048e8", "#c2255c", "#f08c00", "#0c8599", "#5c7cfa"];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const load = (k) => {
  for (const key of [k, k.replace(/^spiza-/, "kupovina-")]) {
    try { const v = JSON.parse(localStorage.getItem(key)); if (v) return v; } catch {}
  }
  return {};
};
const stampNow = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}. ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const byName = (a, b) => a.name.localeCompare(b.name, "hr");
const icon = (name) => `<ha-icon icon="mdi:${name}"></ha-icon>`;

const CSS = `
ha-card{display:block;max-width:760px;margin:0 auto;padding:16px}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.grow{flex:1;min-width:140px}
p{color:var(--secondary-text-color)}
.meta{color:var(--secondary-text-color);font-size:.9em;margin:4px 0 8px}
.store{margin-bottom:16px}

button{font:inherit;min-height:40px;padding:0 16px;border-radius:12px;border:1px solid transparent;
 background:var(--secondary-background-color,var(--input-fill-color));
 color:var(--primary-text-color);cursor:pointer;box-sizing:border-box}
button:disabled{opacity:.45;cursor:default}
.primary{background:var(--primary-color);color:var(--text-primary-color,var(--text-on-primary-color,#fff))}
.ghost{background:transparent;color:var(--primary-color)}
.danger{background:transparent;color:var(--error-color)}
.delbtn{background:var(--error-color);color:var(--text-primary-color,#fff);border-color:transparent}
.iconbtn{min-width:40px;width:40px;padding:0;display:inline-flex;align-items:center;justify-content:center}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--primary-color);outline-offset:0}

input,select{font:inherit;min-height:40px;border-radius:12px;padding:0 12px;box-sizing:border-box;
 border:1px solid var(--input-border-color,var(--divider-color));
 background:var(--input-fill-color,var(--secondary-background-color));
 color:var(--primary-text-color)}
input[type=number]{width:84px;padding:0 8px}
input[type=checkbox]{width:22px;height:22px;min-height:22px;accent-color:var(--primary-color);padding:0}

.tabs{display:flex;gap:8px;margin-bottom:16px}
.tabs button{flex:1;background:transparent;color:var(--secondary-text-color)}
.tabs .on{background:var(--primary-color);color:var(--text-primary-color,var(--text-on-primary-color,#fff))}

.group{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:18px 0 6px;padding-left:10px;
 border-left:6px solid var(--c,var(--primary-color))}
.group h3{margin:0;flex:1;min-width:120px;font-size:1.05em;font-weight:600}
.group select{min-height:36px;font-size:.9em;padding:0 8px}

.item{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--divider-color)}
.item span{flex:1;overflow-wrap:anywhere}
.done span{text-decoration:line-through;opacity:.5}

.chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.chips button{min-height:36px;padding:0 14px;border-radius:999px;
 background:var(--chip-background-color,var(--secondary-background-color));
 border:1px solid var(--chip-border-color,var(--divider-color))}

.empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:28px 8px;
 color:var(--secondary-text-color);text-align:center}

.footer{display:flex;gap:8px;margin-top:20px}
.footer .primary{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.flash{margin-top:12px;padding:8px 12px;border-radius:12px;background:var(--secondary-background-color);
 font-size:.9em;color:var(--primary-text-color)}

.overlay{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.5);
 display:flex;align-items:center;justify-content:center;padding:16px}
.modal{background:var(--card-background-color,var(--ha-card-background,var(--secondary-background-color)));
 color:var(--primary-text-color);width:100%;max-width:460px;max-height:85vh;overflow:auto;padding:20px;
 border-radius:var(--ha-card-border-radius,var(--card-border-radius,12px));
 box-shadow:0 10px 40px rgba(0,0,0,.35)}
.modal h2{margin:0 0 12px;font-size:1.3em;font-weight:600}
.modal .actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
.modal label{display:flex;align-items:center;gap:10px;padding:6px 0;cursor:pointer}
.lbl{margin:10px 0 4px;color:var(--secondary-text-color);font-size:.9em;font-weight:600}
.preview{white-space:pre-wrap;background:var(--secondary-background-color);border-radius:12px;
 padding:12px;margin:12px 0;font-size:.95em}

ha-icon{width:22px;height:22px;--mdc-icon-size:22px}
.iconbtn ha-icon{width:20px;height:20px;--mdc-icon-size:20px}
`;

class SpizaCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.tab = "lists";
    this.draft = { art: "", store: "", newStore: "", search: "" };
    this.queue = Promise.resolve();
    this.modal = null;        // aktivni dijalog
    this.editStore = null;    // prodavaonica čija je grupa u načinu "Uredi"
    this.sel = new Set();     // označene stavke liste (za kopiranje)
    this.pathLoc = null;      // "store:loc" otvoren uređivač putanje
    this.users = null;        // HA korisnici (za slanje)
    this.usersAt = 0;
    this.emailAvailable = false;
    this.flash = null;

    this.shadowRoot.addEventListener("click", (e) => this.onClick(e));
    this.shadowRoot.addEventListener("input", (e) => this.onInput(e));
    this.shadowRoot.addEventListener("change", (e) => this.onChange(e));
    this.shadowRoot.addEventListener("keydown", (e) => this.onKeydown(e));
  }

  setConfig() {}
  getCardSize() { return 12; }
  set hass(hass) { this._hass = hass; this.subscribe(); }
  connectedCallback() { this.subscribe(); }
  disconnectedCallback() {
    this.unsub?.then((u) => u());
    this.unsub = null;
  }

  subscribe() {
    if (!this._hass || this.unsub || !this.isConnected) return;
    this.unsub = this._hass.connection.subscribeMessage(
      (data) => {
        if (!data || !Array.isArray(data.stores)) {
          this.shadowRoot.innerHTML =
            "<ha-card style='padding:16px'>Pronađeni su stari podaci (v1). " +
            "Ponovno pokreni Home Assistant nakon nadogradnje.</ha-card>";
          return;
        }
        this.data = data;
        this.render();
      },
      { type: "spiza/subscribe" }
    );
    this.unsub.catch(() => {
      this.shadowRoot.innerHTML = "<ha-card style='padding:16px'>Integracija „spiza“ nije učitana.</ha-card>";
    });
  }

  // Izmjene idu jedna po jedna; kod sukara s drugim uređajem ponovi.
  change(fn) {
    this.queue = this.queue.then(async () => {
      for (let i = 0; i < 3; i++) {
        const d = structuredClone(this.data);
        fn(d);
        try {
          const { rev } = await this._hass.callWS({
            type: "spiza/save", rev: d.rev, stores: d.stores, items: d.items, lists: d.lists,
          });
          if (this.data.rev < rev) this.data = { ...d, rev };
          this.render();
          return;
        } catch (err) {
          if (err.code !== "conflict") break;
        }
      }
      this.doFlash("Spremanje nije uspjelo, pokušaj ponovno.");
      this.render();
    });
  }

  // Promjena na trenutno otvorenoj listi.
  changeList(fn) {
    const id = this.list.id;
    this.change((d) => {
      const l = d.lists.find((x) => x.id === id);
      if (l) fn(l, d);
    });
  }

  get listId() { return localStorage.getItem("spiza-list") || localStorage.getItem("kupovina-list"); }
  set listId(v) { localStorage.setItem("spiza-list", v); }
  get list() {
    return this.data.lists.find((l) => l.id === this.listId) || this.data.lists[0];
  }
  itemById(id) { return this.data.items.find((i) => i.id === id); }

  // Redoslijed stavki unutar grupe prodavaonice na listi:
  // s odabranom lokacijom po putanji (neraspoređeni na kraj po redu dodavanja),
  // bez nje po redu dodavanja.
  sortedEntries(list, store) {
    const withIdx = list.items.map((e, i) => ({ e, i })).filter((x) => x.e.store === store.id);
    const loc = store.locations.find((l) => l.id === list.loc?.[store.id]);
    const path = loc ? loc.path : null;
    const key = (x) => {
      if (!path) return x.i;
      const p = path.indexOf(x.e.item);
      return p < 0 ? 1e9 + x.i : p;
    };
    return withIdx.sort((a, b) => key(a) - key(b) || a.i - b.i).map((x) => x.e);
  }

  onInput(e) {
    const t = e.target;
    if (t.dataset.m != null && this.modal) {
      this.modal[t.dataset.m] = t.value;
      return;
    }
    const k = t.dataset.d;
    if (!k) return;
    this.draft[k] = t.value;
    if (k === "search") this.filter();
  }

  onChange(e) {
    const t = e.target;
    if (t.dataset.a === "load") {
      this.listId = t.value;
      this.editStore = null;
      this.sel.clear();
      this.render();
      return;
    }
    if (t.dataset.a === "locSel") {
      const { store: storeId } = t.dataset;
      const locId = t.value;
      this.changeList((l) => {
        if (locId) { (l.loc ??= {})[storeId] = locId; }
        else if (l.loc) delete l.loc[storeId];
      });
      return;
    }
    if (t.dataset.user) {  // odabir primalaca u dijalogu slanja
      const set = this.modal.sel ??= new Set();
      t.checked ? set.add(t.dataset.user) : set.delete(t.dataset.user);
      this.render();
      return;
    }
    if (t.dataset.show) {  // koje se osobe prikazuju (zajednička postavka)
      const hidden = new Set(this.data.hidden || []);
      t.checked ? hidden.delete(t.dataset.show) : hidden.add(t.dataset.show);
      this.data.hidden = [...hidden];
      this._hass.callWS({ type: "spiza/set_hidden", hidden: this.data.hidden })
        .catch((err) => alert(`Spremanje nije uspjelo: ${err.message}`));
      this.render();
      return;
    }
    if (t.dataset.m && this.modal) {  // kvačice/izbori unutar dijaloga
      if (t.type === "checkbox") this.modal[t.dataset.m] = t.checked;
      else if (t.tagName === "SELECT") this.modal[t.dataset.m] = t.value;
      if (t.type === "checkbox") this.render();
      return;
    }
    if (t.dataset.sel) {  // odabir stavke u načinu "Uredi"
      t.checked ? this.sel.add(t.dataset.sel) : this.sel.delete(t.dataset.sel);
      this.render();
      return;
    }
    const { f, id } = t.dataset;
    if (!f) return;
    const value = f === "done" ? t.checked
      : f === "qty" ? Math.max(0, Number(t.value) || 0)
      : t.value;
    this.changeList((l) => {
      const item = l.items.find((x) => x.id === id);
      if (item) item[f] = value;
    });
  }

  onKeydown(e) {
    if (e.key === "Escape" && this.modal) { this.closeModal(); return; }
    if (e.key !== "Enter") return;
    const t = e.target;
    const act = t.dataset.enter;
    if (!act) return;
    e.preventDefault();
    const sel = `[data-a="${act}"]${t.dataset.id ? `[data-id="${t.dataset.id}"]` : ""}`;
    this.shadowRoot.querySelector(sel)?.click();
  }

  onClick(e) {
    if (e.target.classList?.contains("overlay")) { this.closeModal(); return; }
    const el = e.target.closest("button[data-a]");
    if (!el) return;
    const { a, id } = el.dataset;
    const d = this.data;
    const l = this.list;

    if (a === "tab") { this.tab = id; this.editStore = null; this.render(); }
    if (a === "emptyStores") { this.tab = "stores"; this.render(); }

    // ---------- tab "Svi artikli" ----------
    if (a === "addArt") {
      const name = this.draft.art.trim();
      const storeId = this.draft.store || d.stores[0]?.id;
      if (!name || !storeId) return;
      this.draft.art = "";
      this.change((dd) => {
        const st = dd.stores.find((s) => s.id === storeId);
        if (!st) return;
        const exists = st.items.some((iid) => {
          const it = dd.items.find((i) => i.id === iid);
          return it && it.name.toLowerCase() === name.toLowerCase();
        });
        if (!exists) {
          const nid = uid();
          dd.items.push({ id: nid, name, usage: 0 });
          st.items.push(nid);
        }
      });
    }
    if (a === "editItem") {
      const it = this.itemById(id);
      this.openModal({ type: "editItem", id, name: it.name });
    }
    if (a === "saveItem") {
      const m = this.modal;
      const name = (m.name || "").trim();
      if (!name) return;
      this.change((dd) => {
        const it = dd.items.find((i) => i.id === m.id);
        if (it) it.name = name;
      });
      this.closeModal();
    }
    if (a === "delItem") {
      const it = this.itemById(id);
      this.openModal({
        type: "confirm", title: "Obrisati artikl?",
        text: `„${it.name}“ se briše iz kataloga, svih lista i putanja.`,
        ok: "Obriši",
        run: () => this.change((dd) => {
          dd.items = dd.items.filter((i) => i.id !== id);
          for (const st of dd.stores) st.items = st.items.filter((x) => x !== id);
          for (const st of dd.stores) for (const loc of st.locations) loc.path = loc.path.filter((x) => x !== id);
          for (const li of dd.lists) li.items = li.items.filter((x) => x.item !== id);
        }),
      });
    }

    // ---------- tab "Prodavaonice" ----------
    if (a === "addStore") {
      const name = (this.draft.newStore || "").trim();
      if (!name) return;
      this.draft.newStore = "";
      this.change((dd) => {
        if (!dd.stores.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
          dd.stores.push({
            id: uid(), name, items: [], locations: [],
            color: PALETTE[dd.stores.length % PALETTE.length],
          });
        }
      });
    }
    if (a === "editStore") {
      const st = d.stores.find((s) => s.id === id);
      this.openModal({ type: "editStore", id, name: st.name });
    }
    if (a === "saveStore") {
      const m = this.modal;
      const name = (m.name || "").trim();
      if (!name) return;
      this.change((dd) => {
        const st = dd.stores.find((s) => s.id === m.id);
        if (st) st.name = name;
      });
      this.closeModal();
    }
    if (a === "delStore") {
      const st = d.stores.find((s) => s.id === id);
      this.openModal({
        type: "confirm", title: "Obrisati prodavaonicu?",
        text: `Brišu se lokacije i putanje „${st.name}“. Artikli ostaju u katalogu, ` +
              "a zapisi te prodavaonice uklanjaju se iz lista.",
        ok: "Obriši",
        run: () => this.change((dd) => {
          dd.stores = dd.stores.filter((s) => s.id !== id);
          for (const li of dd.lists) {
            li.items = li.items.filter((x) => x.store !== id);
            if (li.loc) delete li.loc[id];
          }
          if (this.draft.store === id) this.draft.store = "";
          if (this.editStore === id) this.editStore = null;
        }),
      });
    }
    if (a === "addLoc") {
      const name = (this.draft["loc_" + id] || "").trim();
      if (!name) return;
      this.draft["loc_" + id] = "";
      this.change((dd) => {
        const st = dd.stores.find((s) => s.id === id);
        if (st && !st.locations.some((x) => x.name.toLowerCase() === name.toLowerCase())) {
          st.locations.push({ id: uid(), name, path: [] });
        }
      });
    }
    if (a === "editLoc") {
      const [storeId, locId] = id.split(":");
      const loc = d.stores.find((s) => s.id === storeId)?.locations.find((x) => x.id === locId);
      this.openModal({ type: "editLoc", storeId, locId, name: loc.name });
    }
    if (a === "saveLoc") {
      const m = this.modal;
      const name = (m.name || "").trim();
      if (!name) return;
      this.change((dd) => {
        const loc = dd.stores.find((s) => s.id === m.storeId)
          ?.locations.find((x) => x.id === m.locId);
        if (loc) loc.name = name;
      });
      this.closeModal();
    }
    if (a === "delLoc") {
      const [storeId, locId] = id.split(":");
      const loc = d.stores.find((s) => s.id === storeId)?.locations.find((x) => x.id === locId);
      this.openModal({
        type: "confirm", title: "Obrisati lokaciju?",
        text: `Lokacija „${loc.name}“ i njezina putanja brišu se. Artikli ostaju u prodavaonici.`,
        ok: "Obriši",
        run: () => this.change((dd) => {
          const st = dd.stores.find((s) => s.id === storeId);
          if (!st) return;
          st.locations = st.locations.filter((x) => x.id !== locId);
          for (const li of dd.lists) {
            if (li.loc && li.loc[storeId] === locId) delete li.loc[storeId];
          }
          if (this.pathLoc === id) this.pathLoc = null;
        }),
      });
    }
    if (a === "pathToggle") {
      this.pathLoc = this.pathLoc === id ? null : id;
      this.render();
    }
    if (a === "pathUp" || a === "pathDown") {
      const [storeId, locId, i] = id.split(":");
      this.change((dd) => {
        const path = dd.stores.find((s) => s.id === storeId)
          ?.locations.find((x) => x.id === locId)?.path;
        if (!path) return;
        const j = a === "pathUp" ? +i - 1 : +i + 1;
        if (j < 0 || j >= path.length) return;
        [path[+i], path[j]] = [path[j], path[+i]];
      });
    }
    if (a === "pathDel") {
      const [storeId, locId, i] = id.split(":");
      this.change((dd) => {
        const path = dd.stores.find((s) => s.id === storeId)
          ?.locations.find((x) => x.id === locId)?.path;
        if (path) path.splice(+i, 1);
      });
    }
    if (a === "pathAdd") {
      const [storeId, locId, itemId] = id.split(":");
      this.change((dd) => {
        const loc = dd.stores.find((s) => s.id === storeId)
          ?.locations.find((x) => x.id === locId);
        if (loc && !loc.path.includes(itemId)) loc.path.push(itemId);
      });
    }

    // ---------- liste ----------
    if (a === "newList") { this.openModal({ type: "newList", name: "", stamp: !!load("spiza-new").stamp }); }
    if (a === "createList") {
      const m = this.modal;
      let name = (m.name || "").trim();
      if (!name) return;
      localStorage.setItem("spiza-new", JSON.stringify({ stamp: m.stamp }));
      if (m.stamp) name = `${name} - ${stampNow()}`;
      const nid = uid();
      this.listId = nid;
      this.change((dd) => dd.lists.push({ id: nid, name, loc: {}, items: [] }));
      this.closeModal();
    }
    if (a === "manage") { this.openModal({ type: "manage", renameId: null, renameVal: "" }); }
    if (a === "renameList") {
      const li = d.lists.find((x) => x.id === id);
      const m = this.modal;
      m.renameId = id;
      m.renameVal = li.name;
      this.render();
    }
    if (a === "cancelRename") {
      this.modal.renameId = null;
      this.render();
    }
    if (a === "saveRename") {
      const m = this.modal;
      const name = (m.renameVal || "").trim();
      const rid = m.renameId;  // uhvatiti prije asinkrone izmjene
      if (!name || !rid) return;
      this.change((dd) => {
        const li = dd.lists.find((x) => x.id === rid);
        if (li) li.name = name;
      });
      m.renameId = null;
      this.render();
    }
    if (a === "delList") {
      const li = d.lists.find((x) => x.id === id);
      this.openModal({
        type: "confirm", title: "Obrisati listu?",
        text: `Lista „${li.name}“ i svi njezini artikli bit će trajno obrisani.`,
        ok: "Obriši",
        run: () => this.change((dd) => {
          dd.lists = dd.lists.filter((x) => x.id !== id);
        }),
      });
    }

    // ---------- stavke na listi ----------
    if (a === "add") {  // čip iz "Dodaj iz"
      const storeId = el.dataset.store;
      this.changeList((li, dd) => {
        if (li.items.some((x) => x.item === id)) return;
        li.items.push({ id: uid(), item: id, store: storeId, qty: 1, unit: "kom", done: false });
        const it = dd.items.find((i) => i.id === id);
        if (it) it.usage = (it.usage || 0) + 1;
      });
    }
    if (a === "remove") {
      this.changeList((li) => { li.items = li.items.filter((x) => x.id !== id); });
    }
    if (a === "entryUp" || a === "entryDown") {
      const storeId = el.dataset.store;
      const i = +el.dataset.i;
      this.changeList((li) => {
        const idxs = li.items.map((e, k) => ({ e, k }))
          .filter((x) => x.e.store === storeId).map((x) => x.k);
        const a1 = idxs[i];
        const a2 = idxs[a === "entryUp" ? i - 1 : i + 1];
        if (a1 == null || a2 == null) return;
        [li.items[a1], li.items[a2]] = [li.items[a2], li.items[a1]];
      });
    }
    if (a === "editGroup") {
      this.editStore = this.editStore === id ? null : id;
      this.sel.clear();
      this.render();
    }
    if (a === "copySel") {
      if (!this.sel.size) return;
      const others = d.stores.filter((s) => s.id !== this.editStore);
      this.openModal({ type: "copy", fromStore: this.editStore, target: others[0]?.id || "" });
    }
    if (a === "copyTo") {
      const target = this.modal.target;
      const ids = [...this.sel];
      this.sel.clear();
      this.editStore = null;
      this.changeList((li, dd) => {
        for (const eid of ids) {
          const src = li.items.find((x) => x.id === eid);
          if (!src || src.store === target) continue;
          if (li.items.some((x) => x.item === src.item && x.store === target)) continue;  // već postoji
          li.items.push({ id: uid(), item: src.item, store: target, qty: src.qty, unit: src.unit, done: false });
          const st = dd.stores.find((s) => s.id === target);
          if (st && !st.items.includes(src.item)) st.items.push(src.item);
          const it = dd.items.find((i) => i.id === src.item);
          if (it) it.usage = (it.usage || 0) + 1;
        }
      });
      this.closeModal();
    }
    if (a === "clearDone") {
      if (!l) return;
      const n = l.items.filter((x) => x.done).length;
      if (!n) return;
      this.openModal({
        type: "confirm", title: "Očistiti kupljene?",
        text: `Označeni artikli (${n}) uklanjaju se s liste „${l.name}“.`,
        ok: "Očisti",
        run: () => this.changeList((li) => { li.items = li.items.filter((x) => !x.done); }),
      });
    }

    // ---------- slanje ----------
    if (a === "send") { this.openSend(); }
    if (a === "sendGo") { this.doSend(); }

    if (a === "people") { this.modal.people = !this.modal.people; this.render(); }

    // ---------- dijalozi ----------
    if (a === "close") { this.closeModal(); }
    if (a === "confirm") {
      const run = this.modal.run;
      this.closeModal();
      run();
    }
  }

  filter() {
    const q = (this.draft.search || "").toLowerCase();
    this.shadowRoot.querySelectorAll("[data-n]").forEach((b) => {
      b.hidden = q && !b.dataset.n.includes(q);
    });
  }

  openModal(m) {
    this.modal = m;
    this._focusModal = true;
    this.render();
  }
  closeModal() {
    this.modal = null;
    this.render();
  }
  doFlash(text) {
    this.flash = text;
    this.render();
    clearTimeout(this._flashT);
    this._flashT = setTimeout(() => { this.flash = null; this.render(); }, 5000);
  }

  openSend() {
    const last = load("spiza-send");  // stanje kod zadnjeg slanja
    this.openModal({ type: "send", sel: new Set(), notify: last.notify ?? true,
      email: last.email ?? null, onlyOpen: last.onlyOpen ?? true, sending: false });
    if (Date.now() - this.usersAt > 60000) {
      this._hass.callWS({ type: "spiza/users" })
        .then((r) => {
          this.users = r.people || [];
          this.emailAvailable = !!r.email;
          this.usersAt = Date.now();
          if (this.modal?.type === "send" && this.modal.email === null) {
            this.modal.email = this.emailAvailable;
          }
          this.render();
        })
        .catch(() => {
          this.users = [];
          this.emailAvailable = false;
          this.usersAt = Date.now();
          if (this.modal?.type === "send" && this.modal.email === null) this.modal.email = false;
          this.render();
        });
    } else if (this.modal.email === null) {
      this.modal.email = this.emailAvailable;
      this.render();
    }
  }

  composeMessage(list, onlyOpen) {
    const lines = [];
    for (const store of this.data.stores) {
      const entries = this.sortedEntries(list, store);
      if (!entries.length) continue;
      const locName = store.locations.find((x) => x.id === list.loc?.[store.id])?.name;
      lines.push(`${store.name}${locName ? ` — lokacija ${locName}` : ""}`);
      for (const e of entries) {
        if (e.done && onlyOpen) continue;
        const name = this.itemById(e.item)?.name || "?";
        const q = e.qty > 0 ? `${e.qty} ${e.unit}` : "";
        lines.push(`  ${e.done && !onlyOpen ? "✓ " : ""}${q ? `${q} ` : ""}${name}`);
      }
    }
    return { title: `Kupovina — ${list.name}`, message: lines.join("\n") };
  }

  doSend() {
    const m = this.modal;
    const l = this.list;
    if (!l) return;
    const hidden = this.data.hidden || [];
    const recipients = [...(m.sel || [])].filter((x) => !hidden.includes(x));
    const channels = { notify: !!m.notify, email: !!m.email && this.emailAvailable };
    if (!recipients.length || (!channels.notify && !channels.email)) return;
    localStorage.setItem("spiza-send", JSON.stringify(
      { notify: !!m.notify, email: !!m.email, onlyOpen: !!m.onlyOpen }));
    const { title, message } = this.composeMessage(l, m.onlyOpen);
    m.sending = true;
    this.render();
    this._hass.callWS({ type: "spiza/send", title, message, recipients, channels })
      .then((r) => {
        const parts = [];
        if (r.push) parts.push(`${r.push} push`);
        if (r.email) parts.push(`${r.email} e-pošta`);
        if (r.persistent) parts.push("trajna obavijest");
        let text = `Poslano ✓ ${parts.join(" · ")}`;
        if (r.errors?.length) text += ` — ${r.errors.join("; ")}`;
        this.closeModal();
        this.doFlash(text);
      })
      .catch((err) => {
        this.closeModal();
        this.doFlash(`Slanje nije uspjelo: ${err.message || err}`);
      });
  }

  // =====================================================================
  //  Prikazi
  // =====================================================================

  listsView() {
    const d = this.data;
    if (!d.stores.length) {
      return `<div class="empty">${icon("cart-outline")}
        <div>Još nema ničega — prvo dodaj prodavaonicu.</div>
        <button class="primary" data-a="emptyStores">Dodaj prodavaonicu</button></div>`;
    }
    const l = this.list;
    if (!l) {
      return `<div class="empty">${icon("cart-outline")}
        <div>Još nema nijedne liste.</div>
        <button class="primary" data-a="newList">Nova lista</button></div>`;
    }

    const options = d.lists.map((x) =>
      `<option value="${x.id}" ${x.id === l.id ? "selected" : ""}>${esc(x.name)}</option>`).join("");
    const header = `<div class="row">
      <select class="grow" data-a="load" aria-label="Lista">${options}</select>
      <button class="iconbtn ghost" data-a="newList" aria-label="Nova lista">${icon("plus")}</button>
      <button class="iconbtn ghost" data-a="manage" aria-label="Uredi liste">${icon("dots-horizontal")}</button>
    </div>`;

    const groups = d.stores.map((store) => {
      const entries = this.sortedEntries(l, store);
      if (!entries.length) return "";
      const locId = l.loc?.[store.id];
      const editing = this.editStore === store.id;
      const locSel = store.locations.length ? `<select data-a="locSel" data-store="${store.id}" aria-label="Lokacija">
          <option value="">— redoslijed dodavanja —</option>
          ${store.locations.map((x) =>
            `<option value="${x.id}" ${x.id === locId ? "selected" : ""}>${esc(x.name)}</option>`).join("")}
        </select>` : "";
      const head = `<div class="group" style="--c:${store.color || "#888"}">
        ${icon("storefront")}<h3>${esc(store.name)}</h3>${locSel}
        <button class="iconbtn ghost" data-a="editGroup" data-id="${store.id}"
          aria-label="${editing ? "Završi uređivanje" : "Uredi"}">${icon(editing ? "check" : "pencil")}</button>
      </div>`;
      const rows = editing ? this.editRows(l, store) : entries.map((e) => this.entryRow(e)).join("");
      return head + (rows || "<p>(prazno)</p>") + (editing ? this.editBar(l, store) : "");
    }).join("");

    const search = `<div class="row" style="margin-top:20px">
      <input class="grow" data-d="search" placeholder="Traži artikl" value="${esc(this.draft.search)}"></div>`;

    const done = l.items.filter((x) => x.done).length;
    const footer = `<div class="footer">
      <button class="primary" data-a="send" ${l.items.length ? "" : "disabled"}>${icon("send")} Pošalji listu</button>
      <button class="ghost" data-a="clearDone" ${done ? "" : "disabled"}>Očisti kupljene${done ? ` (${done})` : ""}</button>
    </div>${this.flash ? `<div class="flash">${esc(this.flash)}</div>` : ""}`;

    return header + (groups || "<p>Lista je prazna. Dodaj artikle ispod.</p>") + search + this.chipsHTML(l) + footer;
  }

  entryRow(e) {
    const name = this.itemById(e.item)?.name || "?";
    return `<div class="item ${e.done ? "done" : ""}">
      <input type="checkbox" data-f="done" data-id="${e.id}" ${e.done ? "checked" : ""} aria-label="U košarici">
      <span>${esc(name)}</span>
      <input type="number" min="0" step="any" data-f="qty" data-id="${e.id}" value="${e.qty}" aria-label="Količina">
      <select data-f="unit" data-id="${e.id}" aria-label="Jedinica">${UNITS.map((u) =>
        `<option ${u === e.unit ? "selected" : ""}>${u}</option>`).join("")}</select>
    </div>`;
  }

  editRows(l, store) {
    const entries = this.sortedEntries(l, store);
    const positions = l.items.map((e, k) => ({ e, k })).filter((x) => x.e.store === store.id);
    const pathSort = !!l.loc?.[store.id];  // redoslijed tada određuje putanja
    return entries.map((e) => {
      const i = positions.findIndex((x) => x.e === e);
      const name = this.itemById(e.item)?.name || "?";
      return `<div class="item">
        <input type="checkbox" data-sel="${e.id}" ${this.sel.has(e.id) ? "checked" : ""} aria-label="Odaberi">
        <span>${esc(name)}</span>
        ${pathSort ? "" : `<button class="iconbtn ghost" data-a="entryUp" data-store="${store.id}" data-i="${i}" aria-label="Gore">${icon("chevron-up")}</button>
        <button class="iconbtn ghost" data-a="entryDown" data-store="${store.id}" data-i="${i}" aria-label="Dolje">${icon("chevron-down")}</button>`}
        <button class="iconbtn danger" data-a="remove" data-id="${e.id}" aria-label="Ukloni">${icon("close")}</button>
      </div>`;
    }).join("");
  }

  editBar(l, store) {
    const n = this.sel.size;
    const note = l.loc?.[store.id]
      ? `<p class="meta">Redoslijed određuje putanja (odabrana lokacija).</p>` : "";
    return `${note}<div class="row" style="margin:8px 0 0">
      <button class="ghost" data-a="copySel" ${n ? "" : "disabled"}>
        Kopiraj označene${n ? ` (${n})` : ""} u drugu prodavaonicu…</button></div>`;
  }

  chipsHTML(list) {
    const used = new Set(list.items.map((x) => x.item));
    const sections = this.data.stores.map((store) => {
      const chips = store.items
        .filter((iid) => !used.has(iid))
        .map((iid) => ({ iid, it: this.itemById(iid) }))
        .filter((x) => x.it)
        .sort((a, b) => (b.it.usage || 0) - (a.it.usage || 0))  // stabilno: isti broj zadržava redoslijed upisa
        .map((x) => `<button data-a="add" data-id="${x.iid}" data-store="${store.id}"
          data-n="${esc(x.it.name.toLowerCase())}">+ ${esc(x.it.name)}</button>`).join("");
      return chips ? `<div class="group" style="--c:${store.color || "#888"}">
          <h3>Dodaj iz: ${esc(store.name)}</h3></div><div class="chips">${chips}</div>` : "";
    }).join("");
    return sections;
  }

  articlesView() {
    const d = this.data;
    if (!d.stores.length) {
      return `<div class="empty">${icon("storefront")}
        <div>Nema prodavaonica — dodaj ih u tabu „Prodavaonice“.</div>
        <button class="primary" data-a="emptyStores">Dodaj prodavaonicu</button></div>`;
    }
    const storeId = d.stores.some((s) => s.id === this.draft.store)
      ? this.draft.store : d.stores[0].id;
    const opts = d.stores.map((s) =>
      `<option value="${s.id}" ${s.id === storeId ? "selected" : ""}>${esc(s.name)}</option>`).join("");
    const addRow = `<div class="row">
      <input class="grow" data-d="art" data-enter="addArt" placeholder="Naziv artikla" value="${esc(this.draft.art)}">
      <select data-d="store" aria-label="Prodavaonica">${opts}</select>
      <button class="primary" data-a="addArt">Dodaj artikl</button></div>`;

    const itemRow = (it) => `<div class="item"><span>${esc(it.name)}</span>
      ${it.usage ? `<span class="meta">${it.usage}×</span>` : ""}
      <button class="iconbtn ghost" data-a="editItem" data-id="${it.id}" aria-label="Uredi">${icon("pencil")}</button>
      <button class="iconbtn danger" data-a="delItem" data-id="${it.id}" aria-label="Obriši">${icon("delete")}</button></div>`;

    const groups = d.stores.map((store) => {
      const rows = store.items.map((iid) => this.itemById(iid)).filter(Boolean).sort(byName).map(itemRow).join("");
      return `<div class="group" style="--c:${store.color || "#888"}">${icon("storefront")}
        <h3>${esc(store.name)}</h3></div>${rows || "<p>Još nema artikala.</p>"}`;
    }).join("");

    const orphanIds = d.items.filter((it) => !d.stores.some((s) => s.items.includes(it.id)));
    const orphans = orphanIds.length ? `<div class="group" style="--c:var(--divider-color)">
      ${icon("help-circle-outline")}<h3>Bez prodavaonice</h3></div>
      ${orphanIds.sort(byName).map(itemRow).join("")}` : "";

    return addRow + groups + orphans;
  }

  storesView() {
    const d = this.data;
    const addRow = `<div class="row">
      <input class="grow" data-d="newStore" data-enter="addStore"
        placeholder="Naziv prodavaonice (npr. Lidl)" value="${esc(this.draft.newStore || "")}">
      <button class="primary" data-a="addStore">Dodaj prodavaonicu</button></div>`;

    const cards = d.stores.map((store) => {
      const locs = store.locations.map((loc) => {
        const open = this.pathLoc === `${store.id}:${loc.id}`;
        return `<div class="item">
          ${icon("map-marker-outline")}
          <span>${esc(loc.name)}</span>
          <span class="meta">putanja: ${loc.path.length}</span>
          <button class="iconbtn ghost" data-a="pathToggle" data-id="${store.id}:${loc.id}"
            aria-label="Putanja">${icon(open ? "check" : "map-marker-path")}</button>
          <button class="iconbtn ghost" data-a="editLoc" data-id="${store.id}:${loc.id}" aria-label="Uredi">${icon("pencil")}</button>
          <button class="iconbtn danger" data-a="delLoc" data-id="${store.id}:${loc.id}" aria-label="Obriši">${icon("delete")}</button>
        </div>${open ? this.pathRows(store, loc) : ""}`;
      }).join("");
      return `<div class="store">
        <div class="group" style="--c:${store.color || "#888"}">${icon("storefront")}
          <h3>${esc(store.name)}</h3>
          <button class="iconbtn ghost" data-a="editStore" data-id="${store.id}" aria-label="Uredi">${icon("pencil")}</button>
          <button class="iconbtn danger" data-a="delStore" data-id="${store.id}" aria-label="Obriši">${icon("delete")}</button>
        </div>
        <p class="meta">${store.items.length} artikala · ${store.locations.length} lokacija</p>
        <div class="row" style="margin-bottom:4px">
          <input class="grow" data-d="loc_${store.id}" data-enter="addLoc" data-id="${store.id}"
            placeholder="Naziv lokacije (npr. Širobuja)" value="${esc(this.draft["loc_" + store.id] || "")}">
          <button data-a="addLoc" data-id="${store.id}">Dodaj lokaciju</button></div>
        ${locs || "<p class='meta'>Lokacije definiraju putanju kretanja kroz trgovinu.</p>"}
      </div>`;
    }).join("");

    return addRow + (cards || "<p>Dodaj prvu prodavaonicu — npr. Lidl, Interspar, Tommy…</p>");
  }

  pathRows(store, loc) {
    const rows = loc.path.map((iid, i) => {
      const it = this.itemById(iid);
      if (!it) return "";
      return `<div class="item"><span class="meta">${i + 1}.</span><span>${esc(it.name)}</span>
        <button class="iconbtn ghost" data-a="pathUp" data-id="${store.id}:${loc.id}:${i}" aria-label="Gore">${icon("chevron-up")}</button>
        <button class="iconbtn ghost" data-a="pathDown" data-id="${store.id}:${loc.id}:${i}" aria-label="Dolje">${icon("chevron-down")}</button>
        <button class="iconbtn danger" data-a="pathDel" data-id="${store.id}:${loc.id}:${i}" aria-label="Izbaci iz putanje">${icon("close")}</button>
      </div>`;
    }).join("");
    const unplaced = store.items
      .filter((iid) => !loc.path.includes(iid))
      .map((iid) => this.itemById(iid)).filter(Boolean);
    const chips = unplaced.map((it) =>
      `<button data-a="pathAdd" data-id="${store.id}:${loc.id}:${it.id}">+ ${esc(it.name)}</button>`).join("");
    return `${rows || "<p class='meta'>Putanja je prazna.</p>"}
      ${unplaced.length ? `<div class="chips">${chips}</div>` : ""}
      <p class="meta">Redoslijed = kretanje od ulaza do blagajne. Klik na „+“ dodaje artikl na kraj putanje.</p>`;
  }

  modalHTML() {
    const m = this.modal;
    if (!m) return "";
    const overlay = (html) => `<div class="overlay"><div class="modal">${html}</div></div>`;
    const actions = (ok, okCls = "primary", okLabel) =>
      `<div class="actions"><button data-a="close">Odustani</button>
       <button class="${okCls}" data-a="${ok}">${okLabel}</button></div>`;

    if (m.type === "confirm") {
      return overlay(`<h2>${esc(m.title)}</h2><p>${esc(m.text)}</p>
        <div class="actions"><button data-a="close">Odustani</button>
        <button class="delbtn" data-a="confirm">${esc(m.ok || "Potvrdi")}</button></div>`);
    }
    if (m.type === "newList") {
      return overlay(`<h2>Nova lista</h2>
        <input class="grow" data-m="name" data-enter="createList" style="width:100%"
          placeholder="Naziv liste (npr. Kupi sutra)" value="${esc(m.name || "")}">
        <label><input type="checkbox" data-m="stamp" ${m.stamp ? "checked" : ""}>
          <span>Dodaj datum i vrijeme</span></label>
        ${actions("createList", "primary", "Stvori")}`);
    }
    if (m.type === "editItem" || m.type === "editStore" || m.type === "editLoc") {
      const titles = { editItem: "Uredi artikl", editStore: "Uredi prodavaonicu", editLoc: "Uredi lokaciju" };
      const save = { editItem: "saveItem", editStore: "saveStore", editLoc: "saveLoc" }[m.type];
      return overlay(`<h2>${titles[m.type]}</h2>
        <input class="grow" data-m="name" data-enter="${save}" style="width:100%"
          placeholder="Naziv" value="${esc(m.name || "")}">
        ${actions(save, "primary", "Spremi")}`);
    }
    if (m.type === "manage") {
      const rows = this.data.lists.map((li) => {
        if (m.renameId === li.id) {
          return `<div class="item">
            <input class="grow" data-m="renameVal" data-enter="saveRename" value="${esc(m.renameVal || "")}" aria-label="Novi naziv">
            <button class="iconbtn ghost" data-a="saveRename" data-id="${li.id}" aria-label="Spremi">${icon("check")}</button>
            <button class="iconbtn danger" data-a="cancelRename" aria-label="Odustani">${icon("close")}</button></div>`;
        }
        return `<div class="item"><span>${esc(li.name)}${li.id === this.list?.id ? " · aktivna" : ""}</span>
          <button class="iconbtn ghost" data-a="renameList" data-id="${li.id}" aria-label="Preimenuj">${icon("pencil")}</button>
          <button class="iconbtn danger" data-a="delList" data-id="${li.id}" aria-label="Obriši">${icon("delete")}</button></div>`;
      }).join("");
      return overlay(`<h2>Uredi liste</h2>${rows || "<p>Nema lista.</p>"}
        <div class="actions"><button class="primary" data-a="newList">Nova lista</button>
        <button data-a="close">Zatvori</button></div>`);
    }
    if (m.type === "copy") {
      const others = this.data.stores.filter((s) => s.id !== m.fromStore);
      if (!others.length) {
        return overlay(`<h2>Kopiraj označene</h2>
          <p>Nema druge prodavaonice — dodaš je u tabu „Prodavaonice“.</p>
          <div class="actions"><button data-a="close">Zatvori</button></div>`);
      }
      const opts = others.map((s) =>
        `<option value="${s.id}" ${s.id === m.target ? "selected" : ""}>${esc(s.name)}</option>`).join("");
      return overlay(`<h2>Kopiraj označene artikle</h2>
        <div class="lbl">U prodavaonicu</div>
        <select class="grow" data-m="target" style="width:100%">${opts}</select>
        ${actions("copyTo", "primary", "Kopiraj")}`);
    }
    if (m.type === "send") {
      const users = this.users || [];
      const hidden = new Set(this.data.hidden || []);
      const shown = m.people ? users : users.filter((u) => !hidden.has(u.id));
      const userRows = !this.users ? "<p class='meta'>Dohvaćam osobe…</p>"
        : shown.map((u) => m.people
          ? `<label><input type="checkbox" data-show="${u.id}" ${hidden.has(u.id) ? "" : "checked"}>
              <span>${esc(u.name)}</span></label>`
          : `<label><input type="checkbox" data-user="${u.id}" ${(m.sel || new Set()).has(u.id) ? "checked" : ""}>
              <span>${esc(u.name)}${u.phone ? "" : " (nema mobitel)"}</span></label>`).join("")
          || "<p class='meta'>Nema osoba za prikaz.</p>";
      const { title, message } = this.composeMessage(this.list, m.onlyOpen);
      const emailOk = !!this.emailAvailable;
      return overlay(`<h2>${esc(title)}</h2>
         <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div class="lbl">${m.people ? "Označi koje se osobe prikazuju" : "Primaoci"}</div>
          <button class="ghost" data-a="people">${m.people ? "Gotovo" : "Odaberi moguće primaoce"}</button>
        </div>${userRows}
        <div class="lbl">Način slanja</div>
        <label><input type="checkbox" data-m="notify" ${m.notify ? "checked" : ""}>
          <span>Obavijest (mob. aplikacija + HA)</span></label>
        <label><input type="checkbox" data-m="email" ${m.email ? "checked" : ""} ${emailOk ? "" : "disabled"}>
          <span>E-pošta${emailOk ? "" : " (smtp nije konfiguriran)"}</span></label>
        <label><input type="checkbox" data-m="onlyOpen" ${m.onlyOpen ? "checked" : ""}>
          <span>Samo nekupljeno</span></label>
        <div class="lbl">Pregled poruke</div>
        <div class="preview">${esc(message)}</div>
        <div class="actions"><button data-a="close">Odustani</button>
        <button class="primary" data-a="sendGo" ${m.sending ? "disabled" : ""}>${m.sending ? "Šaljem…" : "Pošalji"}</button></div>`);
    }
    return "";
  }

  render() {
    if (!this.data) return;
    const focus = this.shadowRoot.activeElement?.dataset.d;
    const tab = (id, label) =>
      `<button data-a="tab" data-id="${id}" class="${this.tab === id ? "on" : ""}">${label}</button>`;
    const view = this.tab === "lists" ? this.listsView()
      : this.tab === "articles" ? this.articlesView() : this.storesView();
    this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card>
      <div class="row tabs">${tab("lists", "Liste za kupnju")}${tab("articles", "Svi artikli")}${tab("stores", "Prodavaonice")}</div>
      ${view}</ha-card>${this.modalHTML()}`;
    if (focus) this.shadowRoot.querySelector(`[data-d="${focus}"]`)?.focus();
    if (this._focusModal) {
      this._focusModal = false;
      this.shadowRoot.querySelector(".modal input, .modal select")?.focus();
    }
    this.filter();
  }
}

customElements.define("spiza-card", SpizaCard);
// povratna kompatibilnost: dashboardi sa starim type: custom:kupovina-card
if (!customElements.get("kupovina-card")) customElements.define("kupovina-card", SpizaCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "spiza-card", name: "U šta si gleda?!" });
