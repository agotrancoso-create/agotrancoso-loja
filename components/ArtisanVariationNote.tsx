/** Aviso editorial aplicado a todas as peças do catálogo, sem atribuir fabricação à Agô. */
export const ARTISAN_VARIATION_NOTE =
  'As peças em cerâmica podem apresentar pequenas variações de cor, tamanho e acabamento.';

export default function ArtisanVariationNote() {
  return (
    <aside className="ago-artisan-note" aria-label="Peças em cerâmica">
      <span className="ago-artisan-note-label">Sobre as peças em cerâmica</span>
      <p>{ARTISAN_VARIATION_NOTE}</p>
    </aside>
  );
}
