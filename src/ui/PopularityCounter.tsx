import { useEffect, useRef, useState } from "preact/hooks";
import type { Events } from "../kernel/events";
import type { Popularity } from "../modules/Popularity";
import { hop } from "./hop";

interface PopularityCounterProps {
  popularity: Popularity;
  events: Events;
}

/** Shows popularity as points out of a total, such as 13/20, and hops when it changes. */
export function PopularityCounter({ popularity, events }: PopularityCounterProps) {
  const [percent, setPercent] = useState(popularity.percent);
  const counter = useRef<HTMLDivElement>(null);

  useEffect(() => {
    events.on("popularityChanged", () => {
      setPercent(popularity.percent);
      hop(counter.current);
    });
  }, []);

  const totalPoints = getTotalPoints(popularity.customerCap);
  const points = Math.floor((percent / 100) * totalPoints);

  return (
    <div ref={counter} class="counter" role="img" aria-label={`Popularity: ${points} out of ${totalPoints}`}>
      <span class="heart">♥</span>
      {points}/{totalPoints}
    </div>
  );
}

/** As in the original, a customer cap of 5 gives a total of 20, and each extra customer adds 10. */
function getTotalPoints(customerCap: number): number {
  return (customerCap - 5) * 10 + 20;
}
