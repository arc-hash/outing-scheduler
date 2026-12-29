// === [INSTRUCTIONS BLOCK 1: GUEST GUIDE DROPDOWN] START ===
import React, { useState } from "react";

export default function InstructionsCard() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card instructions-card">
      <button
        type="button"
        className="instructions-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>Instructions</span>
        <span className={`instructions-arrow ${open ? "instructions-arrow-open" : ""}`}>
          &#9662;
        </span>
      </button>

      {open && (
        <ul className="instructions-list">
          <li>
            <strong>Add your schedule:</strong> Tap <strong>+ Make a New Guest</strong>,
            type your name, pick <strong>Yes</strong> or <strong>Can&apos;t make it</strong>,
            tap all the dates you&apos;re free, then hit <strong>Submit Response</strong>.
          </li>
          <li>
            <strong>Need to change your answer?</strong> Tap your name in{" "}
            <strong>Guest Responses</strong> and confirm it&apos;s you.
          </li>
          <li>
            <strong>Check back often:</strong> Don&apos;t just set it and forget it&mdash;the
            date can change if someone has a conflict.
          </li>
          <li>
            <strong>Check here first:</strong> Instead of asking in Messenger when
            we&apos;re going, just open this link to see the best date right now.
          </li>
          <li>
            <strong>Help nudge everyone:</strong> Remind others in the chat to put
            their dates in so we can lock in the outing faster.
          </li>
        </ul>
      )}
    </section>
  );
}
// === [INSTRUCTIONS BLOCK 1: GUEST GUIDE DROPDOWN] END ===
