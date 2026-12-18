const EXAMPLES = [
  "Compare the rupee amounts across documents",
  "Check that PAN and GST numbers match",
  "List all dates and flag missing ones",
];

type Props = {
  instruction: string;
  onChange: (instruction: string) => void;
  hint: string | null;
  running: boolean;
  onRun: () => void;
};

export function InstructionForm({ instruction, onChange, hint, running, onRun }: Props) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onRun();
      }}
    >
      <h2>
        <label htmlFor="instruction">Instructions</label>
      </h2>
      <textarea
        id="instruction"
        rows={4}
        placeholder="What should be checked or compared?"
        value={instruction}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="chips">
        {EXAMPLES.map((example) => (
          <button key={example} type="button" className="chip" onClick={() => onChange(example)}>
            {example}
          </button>
        ))}
      </div>
      <div className="run">
        <button type="submit" className="primary" disabled={running || hint !== null}>
          {running ? "Analyzing…" : "Run analysis"}
        </button>
        {hint && <span className="muted">{hint}</span>}
      </div>
    </form>
  );
}
