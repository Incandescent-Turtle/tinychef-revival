import { useEffect, useRef, useState } from "preact/hooks";
import type { Events } from "../kernel/events";
import type { Economy } from "../modules/Economy";
import { CoinAmount } from "./CoinAmount";
import { hop } from "./hop";

interface CoinCounterProps {
  economy: Economy;
  events: Events;
}

/** Shows the player's coins, and hops when they change. */
export function CoinCounter({ economy, events }: CoinCounterProps) {
  const [coins, setCoins] = useState(economy.coins);
  const counter = useRef<HTMLDivElement>(null);

  useEffect(() => {
    events.on("coinsSpent", showCoins);
    events.on("coinsEarned", showCoins);
  }, []);

  function showCoins(): void {
    setCoins(economy.coins);
    hop(counter.current);
  }

  return (
    <div ref={counter} class="counter">
      <CoinAmount amount={coins} />
    </div>
  );
}
