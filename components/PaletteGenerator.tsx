"use client";

import { useState, useEffect } from "react";
import { generateFromSeeds, HarmonyRule } from "@/lib/palette-generation";
import styles from "./PaletteGenerator.module.css";

interface PaletteGeneratorProps {
  seeds: string[];
  onAdd: (hex: string) => void;
  isFull: boolean;
}

const RULES: { label: string; value: HarmonyRule }[] = [
  { label: "Complementary", value: "complementary" },
  { label: "Triadic", value: "triadic" },
  { label: "Analogous", value: "analogous" },
];

export default function PaletteGenerator({ seeds, onAdd, isFull }: PaletteGeneratorProps) {
  const [selectedRule, setSelectedRule] = useState<HarmonyRule | null>(null);
  const [candidates, setCandidates] = useState<string[]>([]);

  useEffect(() => {
    if (seeds.length === 0) {
      setCandidates([]);
      setSelectedRule(null);
    }
  }, [seeds.length]);

  function handleRuleClick(rule: HarmonyRule) {
    setCandidates([]);
    if (seeds.length > 0) {
      setSelectedRule(rule);
      setCandidates(generateFromSeeds(seeds, rule));
    }
  }

  if (seeds.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>Add colors to your palette first to generate harmonies.</p>
      </div>
    );
  }

  return (
    <div className={styles.generator}>
      <div className={styles.seedRow}>
        {seeds.map((hex) => (
          <div
            key={hex}
            className={styles.seedBlock}
            style={{ background: hex }}
            title={hex}
            aria-hidden="true"
          />
        ))}
        <span className={styles.seedLabel}>
          {seeds.length === 1 ? "1 seed color" : `${seeds.length} seed colors`}
        </span>
      </div>

      <div className={styles.ruleGroup} role="group" aria-label="Harmony rules">
        {RULES.map(({ label, value }) => (
          <button
            key={value}
            className={`${styles.ruleButton}${selectedRule === value ? ` ${styles.active}` : ""}`}
            onClick={() => handleRuleClick(value)}
            aria-pressed={selectedRule === value}
          >
            {label}
          </button>
        ))}
      </div>

      {selectedRule === null ? (
        <p className={styles.prompt}>Pick a harmony rule to see suggestions.</p>
      ) : candidates.length === 0 ? (
        <p className={styles.prompt}>No harmonious colors found for these seeds.</p>
      ) : (
        <ul className={styles.candidateRow} aria-label="Generated color suggestions">
          {candidates.map((hex) => (
            <li key={hex} className={styles.candidate}>
              <div className={styles.candidateBlock} style={{ background: hex }} aria-hidden="true" />
              <span className={styles.candidateHex}>{hex}</span>
              <button
                className={styles.addButton}
                onClick={() => onAdd(hex)}
                disabled={isFull}
                aria-label={`Add ${hex} to palette`}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      )}

      {isFull && (
        <p className={styles.fullMessage} role="alert">
          Palette is full (10/10).
        </p>
      )}
    </div>
  );
}
