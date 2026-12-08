"use client";

// import { useGymStore } from "@/stores/gym-store";

export default function HeroRight() {
  //   const { currentGym, liveClasses } = useGymStore();
  const currentGym = {
    name: "afasfd",
    density: 30,
  };

  const liveClasses = [
    {
      id: 1,
      name: "dafas",
      availableSlots: 3,
    },
  ];

  if (!currentGym) return null;

  return (
    <div className="flex flex-col gap-4 w-[320px]">
      {/* 🏢 GYM STATUS */}
      <div className="p-4 rounded-2xl bg-card text-card-foreground border border-border backdrop-blur-md">
        <p className="text-muted-foreground text-sm">Current gym</p>

        <div className="flex justify-between items-center mt-1">
          <h4 className="text-card-foreground font-medium">{currentGym.name}</h4>

          <DensityBadge value={currentGym.density} />
        </div>

        {/* Density bar */}
        <div className="mt-3 h-2 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-700"
            style={{ width: `${currentGym.density}%` }}
          />
        </div>
      </div>

      {/* 🔴 LIVE CLASSES */}
      <div className="p-4 rounded-2xl bg-card text-card-foreground border border-border backdrop-blur-md">
        <div className="flex items-center justify-between">
          <p className="text-card-foreground font-medium">Live now</p>

          <span className="text-xs text-destructive animate-pulse">● LIVE</span>
        </div>

        <div className="mt-3 flex flex-col gap-3">
          {liveClasses.length === 0 ? (
            <p className="text-muted-foreground text-sm">No classes right now</p>
          ) : (
            liveClasses.map((cls) => (
              <div key={cls.id} className="flex items-center justify-between">
                <div>
                  <p className="text-card-foreground text-sm font-medium">{cls.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {cls.availableSlots} slots left
                  </p>
                </div>

                <button className="text-xs px-3 py-1 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition">
                  Join
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function DensityBadge({ value }: { value: number }) {
  let color = "text-success";
  let label = "Empty";

  if (value > 70) {
    color = "text-destructive";
    label = "Crowded";
  } else if (value > 40) {
    color = "text-warning";
    label = "Normal";
  }

  return (
    <span className={`text-xs font-medium ${color}`}>
      {label} ({value}%)
    </span>
  );
}
