"use client";

import React, { useState } from "react";
import { Check, Edit2, Plus, Search, Tag, Trash2, X } from "lucide-react";
import type { Category } from "@/lib/types";

export type PanelProduct = { id: string; name: string; category?: string; price: number; stock: number };

interface Props {
  categories: Category[];
  products: PanelProduct[];
  onCreate: (name: string) => Promise<void>;
  onRename: (category: Category, name: string) => Promise<void>;
  onDelete: (category: Category) => Promise<void>;
  /** Put these products into a category (or "General" to take them out). */
  onAssign: (productIds: string[], categoryName: string) => Promise<void>;
  onAddProduct: (categoryName: string) => void;
  onEditProduct: (productId: string) => void;
}

const same = (a?: string, b?: string) => (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();
const input = "w-full bg-white border border-black/10 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#D4AF37]";
const goldBtn = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#A88426] px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-white hover:bg-[#8A6A1E] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
const plainBtn = "inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-black/10 bg-white px-4 py-2 text-[11px] font-black uppercase tracking-wider text-black hover:border-[#A88426] hover:text-[#A88426] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

/** Inventory → Categories: create categories, then fill each one with existing or new products. */
export default function CategoryPanel({ categories, products, onCreate, onRename, onDelete, onAssign, onAddProduct, onEditProduct }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = categories.find((c) => c.id === selectedId) ?? categories[0] ?? null;
  const countOf = (name: string) => products.filter((p) => same(p.category, name)).length;
  const uncategorised = products.filter((p) => !categories.some((c) => same(c.name, p.category))).length;
  const inside = selected ? products.filter((p) => same(p.category, selected.name)) : [];
  const outside = selected
    ? products.filter((p) => !same(p.category, selected.name) && p.name.toLowerCase().includes(search.trim().toLowerCase()))
    : [];

  const run = async (task: () => Promise<void>, failure: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (err) {
      console.error(err);
      alert(failure);
    } finally {
      setBusy(false);
    }
  };

  const exists = (name: string, exceptId?: string) => categories.some((c) => c.id !== exceptId && same(c.name, name));

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (exists(name)) return alert("That category already exists.");
    run(async () => {
      await onCreate(name);
      setNewName("");
    }, "Could not add the category. Please try again.");
  };

  const saveRename = () => {
    const name = (renaming || "").trim();
    if (!selected || !name) return;
    if (name === selected.name) return setRenaming(null);
    if (exists(name, selected.id)) return alert("That category already exists.");
    run(async () => {
      await onRename(selected, name);
      setRenaming(null);
    }, "Could not rename the category. Please try again.");
  };

  const closePicker = () => {
    setPicking(false);
    setPicked([]);
    setSearch("");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] animate-in fade-in duration-300">
      {/* Category list + create */}
      <div className="bg-white border border-black/10 rounded-2xl shadow-sm overflow-hidden self-start">
        <form onSubmit={create} className="p-4 border-b border-black/10 space-y-2">
          <p className="text-[11px] font-black uppercase tracking-wider">New category</p>
          <div className="flex gap-2">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Shirts" className={input} />
            <button type="submit" disabled={busy || !newName.trim()} className={goldBtn}>
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
        </form>
        <ul className="divide-y divide-black/5 max-h-[60vh] overflow-y-auto">
          {categories.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(c.id);
                  setRenaming(null);
                  closePicker();
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer ${selected?.id === c.id ? "bg-[#D4AF37]/15" : "hover:bg-black/[0.03]"}`}
              >
                <span className="flex items-center gap-2 min-w-0 text-sm font-bold">
                  <Tag className="w-4 h-4 shrink-0 text-[#A88426]" />
                  <span className="break-words">{c.name}</span>
                </span>
                <span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-black">{countOf(c.name)}</span>
              </button>
            </li>
          ))}
        </ul>
        {uncategorised > 0 && (
          <p className="border-t border-black/10 px-4 py-3 text-[11px] font-semibold text-black/55">
            {uncategorised} product{uncategorised === 1 ? "" : "s"} not in any category yet.
          </p>
        )}
      </div>

      {/* Selected category */}
      <div className="bg-white border border-black/10 rounded-2xl shadow-sm overflow-hidden self-start">
        {!selected ? (
          <div className="p-12 text-center">
            <Tag className="w-8 h-8 mx-auto text-[#A88426]" />
            <p className="mt-3 text-base font-bold">Create your first category</p>
            <p className="mt-1 text-xs font-semibold text-black/55">Type a name on the left, then choose which products belong in it.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-black/10">
              {renaming !== null ? (
                <div className="flex gap-2 flex-1 min-w-[220px]">
                  <input autoFocus value={renaming} onChange={(e) => setRenaming(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveRename()} className={input} />
                  <button type="button" onClick={saveRename} disabled={busy} className={goldBtn} aria-label="Save name"><Check className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setRenaming(null)} className={plainBtn} aria-label="Cancel"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-lg font-black break-words">{selected.name}</h3>
                  <button type="button" onClick={() => setRenaming(selected.name)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title="Rename category" aria-label="Rename category"><Edit2 className="w-4 h-4" /></button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete category "${selected.name}"? Its products are kept, but will no longer be in a category.`)) {
                        run(() => onDelete(selected), "Could not delete the category. Please try again.");
                      }
                    }}
                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete category"
                    aria-label="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => (picking ? closePicker() : setPicking(true))} className={plainBtn}>
                  {picking ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />} {picking ? "Close" : "Choose products"}
                </button>
                <button type="button" onClick={() => onAddProduct(selected.name)} className={goldBtn}>
                  <Plus className="w-4 h-4" /> Add new product
                </button>
              </div>
            </div>

            {picking && (
              <div className="border-b border-black/10 bg-black/[0.02] p-4 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search inventory products..." className={`${input} pl-9`} />
                </div>
                <ul className="max-h-64 overflow-y-auto rounded-xl border border-black/10 bg-white divide-y divide-black/5">
                  {outside.map((p) => (
                    <li key={p.id}>
                      <label className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-[#D4AF37]/10">
                        <input
                          type="checkbox"
                          className="accent-[#A88426] w-4 h-4"
                          checked={picked.includes(p.id)}
                          onChange={() => setPicked((prev) => (prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]))}
                        />
                        <span className="flex-1 min-w-0 text-xs font-bold break-words">{p.name}</span>
                        <span className="shrink-0 text-[10px] font-semibold text-black/45">
                          {categories.some((c) => same(c.name, p.category)) ? p.category : "No category"}
                        </span>
                      </label>
                    </li>
                  ))}
                  {outside.length === 0 && <li className="px-3 py-4 text-center text-xs font-semibold text-black/50">No other products found.</li>}
                </ul>
                <button
                  type="button"
                  disabled={busy || picked.length === 0}
                  onClick={() => run(async () => { await onAssign(picked, selected.name); closePicker(); }, "Some products could not be moved. Please try again.")}
                  className={`${goldBtn} w-full`}
                >
                  {busy ? "Saving..." : `Add ${picked.length || ""} to ${selected.name}`}
                </button>
              </div>
            )}

            <ul className="divide-y divide-black/5">
              {inside.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold break-words">{p.name}</p>
                    <p className="text-[11px] font-semibold text-black/50">₹{p.price.toLocaleString("en-IN")} · {p.stock} in stock</p>
                  </div>
                  <button type="button" onClick={() => onEditProduct(p.id)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title="Edit product" aria-label={`Edit ${p.name}`}><Edit2 className="w-4 h-4" /></button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => onAssign([p.id], "General"), "Could not remove the product. Please try again.")}
                    className="p-1.5 rounded-lg text-black/45 hover:text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-40"
                    title="Remove from this category"
                    aria-label={`Remove ${p.name} from ${selected.name}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
              {inside.length === 0 && (
                <li className="px-4 py-10 text-center text-xs font-semibold text-black/50">
                  No products in this category yet. Use “Choose products” or “Add new product”.
                </li>
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
