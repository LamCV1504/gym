export function RecommendList() {
  return (
    <div className="bg-card text-card-foreground p-4 rounded-xl border shadow-sm">
      <h3 className="font-semibold mb-4">Recommended</h3>

      <div className="space-y-3 text-sm">
        <div className="p-3 bg-muted rounded-lg">
          🔥 Fat loss workout plan
        </div>

        <div className="p-3 bg-muted rounded-lg">
          💪 Strength training tips
        </div>

        <div className="p-3 bg-muted rounded-lg">
          🧠 Recovery & stretching
        </div>
      </div>
    </div>
  )
}