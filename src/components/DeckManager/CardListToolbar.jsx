// "Select all" checkbox, plus the bulk-actions toolbar that appears once
// at least one card is selected.
export default function CardListToolbar({
  allSelected,
  onToggleAll,
  selectedCount,
  onSetMode,
  onBulkDelete,
  onClearSelection
}) {
  return (
    <div className="list-toolbar">
      <label className="select-all-label">
        <input type="checkbox" checked={allSelected} onChange={onToggleAll} />
        Tout sélectionner
      </label>

      {selectedCount > 0 && (
        <div className="bulk-toolbar" role="toolbar" aria-label="Actions groupées">
          <span className="bulk-count">{selectedCount} sélectionnée(s)</span>
          <button className="btn btn-sm" onClick={() => onSetMode('tolerant')}>
            Marquer tolérante
          </button>
          <button className="btn btn-sm" onClick={() => onSetMode('strict')}>
            Marquer exacte
          </button>
          <button className="btn btn-sm btn-danger" onClick={onBulkDelete}>
            Supprimer la sélection
          </button>
          <button className="btn btn-sm btn-ghost" onClick={onClearSelection}>
            Désélectionner
          </button>
        </div>
      )}
    </div>
  )
}
