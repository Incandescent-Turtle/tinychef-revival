import { useEffect, useRef } from "preact/hooks";

interface MessageBoxProps {
  message: string;
  onClose(): void;
}

/** Tells the player something, such as why they can't do what they tried. */
export function MessageBox({ message, onClose }: MessageBoxProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  // A dialog is hidden until showModal is called. It also lets Escape close the message.
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} class="menu" onClose={onClose}>
      <p>{message}</p>
      <button class="close" onClick={onClose}>
        OK
      </button>
    </dialog>
  );
}
