// Búsqueda de productos: sin acentos ni mayúsculas; cada palabra escrita debe aparecer en nombre, marca, subcategoría o palabras clave.
export const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function filterProducts(list, { q = '', brand = '', sol = '' } = {}) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if (brand && p.brand !== brand) return false;
    if (sol && p.sol !== sol) return false;
    const hay = norm(`${p.name} ${p.brand} ${p.sub} ${p.keys}`);
    return words.every((w) => hay.includes(w));
  });
}
