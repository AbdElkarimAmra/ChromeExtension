// App.jsx
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

export default function App() {
  const container = useRef(null);

  useGSAP(
    () => {
      gsap.to(".box", { rotation: 180, duration: 0.6 });
    },
    { scope: container }
  );

  return (
    <div ref={container} className="app">
      <div className="box">Hello</div>
    </div>
  );
}
