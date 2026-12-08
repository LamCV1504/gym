export function ClassEventCard({ item }: { item: any }) {
  return (
    <div className="bg-card text-card-foreground p-2 rounded-lg shadow-sm border text-xs">

      <p className="font-medium">{item.name}</p>

      <p className="text-muted-foreground">{item.room}</p>

      <p>{item.time}</p>

      <p className="text-muted-foreground">{item.trainer}</p>

    </div>
  )
}