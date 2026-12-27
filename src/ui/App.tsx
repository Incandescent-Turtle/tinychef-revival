import { useState } from "preact/hooks";

interface AppProps {
  onLightsChange(on: boolean): void;
}

/** A placeholder screen: one button that changes the canvas behind it. */
export function App({ onLightsChange }: AppProps) {
  const [lightsOn, setLightsOn] = useState(true);

  function toggleLights() {
    setLightsOn(!lightsOn);
    onLightsChange(!lightsOn);
  }

  return <button onClick={toggleLights}>Turn the lights {lightsOn ? "off" : "on"}</button>;
}
