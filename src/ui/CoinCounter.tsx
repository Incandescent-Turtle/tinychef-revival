import { useEffect, useRef, useState } from "preact/hooks";
import type { Events } from "../kernel/events";
import type { Economy } from "../modules/Economy";
import { CoinAmount } from "./CoinAmount";

const HOP = [{ transform: "none" }, { transform: "translateY(-6px)" }, { transform: "none" }];
const HOP_MILLISECONDS = 300;

interface CoinCounterProps {
  economy: Economy;
  events: Events;
}

/** Shows the player's coins, and hops when they change. */
export function CoinCounter({ economy, events }: CoinCounterProps) {
  const [coins, setCoins] = useState(economy.coins);
  const counter = useRef<HTMLDivElement>(null);

  useEffect(() => {
    events.on("coinsSpent", () => {
      setCoins(economy.coins);
      counter.current?.animate(HOP, HOP_MILLISECONDS);
    });
  }, []);

  return (
    <div ref={counter} class="coin-counter">
      <CoinAmount amount={coins} />
    </div>
  );
}
