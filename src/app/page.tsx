
"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Flame,
  Heart,
  X,
  Lock,
  Send,
  Compass,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface Lantern {
  id: string;
  recipient: string;
  message: string;
  reflection: string;
  resonance: number;
  x: number;
  y: number;
}

const STARTER_LANTERNS: Lantern[] = [
  {
    id: "starter-1",
    recipient: "To my younger self",
    message:
      "You didn't have to carry everything alone. You made it through the nights you thought would never end.",
    reflection:
      "The weight you carried in silence became the strength you stand on today. Be gentle with who you were.",
    resonance: 142,
    x: 20,
    y: 30,
  },
  {
    id: "starter-2",
    recipient: "To Baba",
    message:
      "I never said thank you enough for the quiet sacrifices you made so I could chase my dreams without worrying.",
    reflection:
      "Gratitude spoken even to the night sky carries a light that never truly goes out.",
    resonance: 215,
    x: 68,
    y: 26,
  },
];

export default function LanternSanctuary() {
  const [lanterns, setLanterns] = useState<Lantern[]>(STARTER_LANTERNS);
  const [selectedLantern, setSelectedLantern] = useState<Lantern | null>(null);

  const [isWriting, setIsWriting] = useState(false);
  const [showEnvironments, setShowEnvironments] = useState(false);

  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");

  const [freeUsesLeft, setFreeUsesLeft] = useState<number>(2);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [myIds, setMyIds] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dissolvingNote, setDissolvingNote] = useState<string | null>(null);

  // Load saved information and lanterns
  useEffect(() => {
    const savedUses = localStorage.getItem("sanctuary_free_uses");

    if (savedUses !== null) {
      setFreeUsesLeft(parseInt(savedUses, 10));
    }

    const savedLikes = localStorage.getItem("sanctuary_liked_ids");

    if (savedLikes) {
      setLikedIds(JSON.parse(savedLikes));
    }

    const savedMine = localStorage.getItem("sanctuary_my_ids");

    if (savedMine) {
      setMyIds(JSON.parse(savedMine));
    }

    fetch("/api/lantern")
      .then((res) => res.json())
      .then((data) => {
        if (data.lanterns && data.lanterns.length > 0) {
          setLanterns(data.lanterns);
        }
      })
      .catch(() => {});
  }, []);

  // React to a lantern
  const handleResonate = async (lantern: Lantern) => {
    if (
      likedIds.includes(lantern.id) ||
      myIds.includes(lantern.id)
    ) {
      return;
    }

    const updatedLikes = [...likedIds, lantern.id];

    setLikedIds(updatedLikes);

    localStorage.setItem(
      "sanctuary_liked_ids",
      JSON.stringify(updatedLikes)
    );

    const updatedLantern = {
      ...lantern,
      resonance: lantern.resonance + 1,
    };

    setLanterns((prev) =>
      prev.map((l) =>
        l.id === lantern.id ? updatedLantern : l
      )
    );

    if (selectedLantern?.id === lantern.id) {
      setSelectedLantern(updatedLantern);
    }

    if (!lantern.id.startsWith("starter-")) {
      try {
        await fetch("/api/lantern", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: lantern.id,
            currentResonance: lantern.resonance,
          }),
        });
      } catch {
        // The local reaction remains saved.
      }
    }
  };

  // Release a lantern
  const handleRelease = async (keepInSky: boolean) => {
    if (!message.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/lantern", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient,
          message,
          hasFreeReflection: freeUsesLeft > 0,
          keepInSky,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(
          data.reason || data.error || "Could not release lantern."
        );
        return;
      }

      const newUses = Math.max(0, freeUsesLeft - 1);

      setFreeUsesLeft(newUses);

      localStorage.setItem(
        "sanctuary_free_uses",
        newUses.toString()
      );

      const created: Lantern = data.lantern;

      const updatedMine = [...myIds, created.id];

      setMyIds(updatedMine);

      localStorage.setItem(
        "sanctuary_my_ids",
        JSON.stringify(updatedMine)
      );

      const submittedText = message.trim();

      setRecipient("");
      setMessage("");
      setIsWriting(false);

      if (keepInSky) {
        setLanterns((prev) => [
          created,
          ...prev.filter((l) => !l.id.startsWith("starter-")),
        ]);

        setSelectedLantern(created);
      } else {
        setDissolvingNote(submittedText);

        setTimeout(() => {
          setDissolvingNote(null);
          setSelectedLantern(created);
        }, 2800);
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden select-none">

      {/* Starfield */}
      <div className="pointer-events-none absolute inset-0 opacity-45">
        {[...Array(40)].map((_, i) => (
          <div
            key={i}
            className="absolute h-1 w-1 rounded-full bg-amber-100/60"
            style={{
              top: `${(i * 29) % 100}%`,
              left: `${(i * 47) % 100}%`,
              opacity: (i % 5) * 0.2 + 0.2,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-6 md:px-12">
        <div>
          <h1 className="text-lg font-medium tracking-wide text-amber-100/90">
            unsaid<span className="text-amber-400">.sky</span>
          </h1>

          <p className="text-xs text-slate-400">
            A quiet place for words never spoken
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowEnvironments(true)}
            className="flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-300 backdrop-blur-md transition hover:border-amber-500/40 hover:text-amber-200"
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Environments</span>
          </button>

          <button
            onClick={() => {
              setErrorMsg(null);
              setIsWriting(true);
            }}
            className="flex items-center gap-2 rounded-full bg-amber-500 px-5 py-2.5 text-sm font-medium text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-95"
          >
            <Flame className="h-4 w-4" />
            Light a Lantern
          </button>
        </div>
      </header>

      {/* Dissolving Private Release Animation */}
      <AnimatePresence>
        {dissolvingNote && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [20, 0, -40, -90],
              scale: [0.95, 1, 1.03, 0.9],
            }}
            transition={{
              duration: 2.8,
              ease: "easeInOut",
            }}
            className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="max-w-md rounded-2xl border border-amber-300/30 bg-amber-500/10 p-6 shadow-[0_0_60px_rgba(245,158,11,0.35)] backdrop-blur-md">
              <p className="text-sm leading-relaxed text-amber-100 italic">
                &ldquo;{dissolvingNote}&rdquo;
              </p>

              <p className="mt-3 text-[11px] tracking-widest text-amber-300/80 uppercase">
                Releasing into the quiet sky...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Lanterns Canvas */}
      <div className="relative h-[calc(100vh-100px)] w-full">
        {lanterns.map((lantern, index) => (
          <motion.button
            key={lantern.id}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 1,
              delay: (index % 8) * 0.1,
            }}
            onClick={() => setSelectedLantern(lantern)}
            style={{
              left: `${lantern.x}%`,
              top: `${lantern.y}%`,
            }}
            className="animate-lantern group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
          >
            <div className="relative flex flex-col items-center">
              <div className="h-14 w-11 rounded-t-2xl rounded-b-lg border border-amber-300/40 bg-gradient-to-b from-amber-300/80 via-amber-500/70 to-orange-600/80 shadow-[0_0_35px_rgba(245,158,11,0.55)] transition-transform duration-300 group-hover:scale-110" />

              <div className="mt-1 h-1.5 w-5 rounded-full bg-amber-200/50 blur-[1px]" />

              <span className="mt-2 max-w-[130px] truncate rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[11px] text-amber-100/80 opacity-85 backdrop-blur-sm transition group-hover:opacity-100">
                {lantern.recipient}
              </span>
            </div>
          </motion.button>
        ))}

        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-center">
          <p className="text-xs tracking-wider text-slate-400/80">
            Tap any glowing lantern to read someone&apos;s unsaid words
          </p>
        </div>
      </div>

      {/* Modal 1: Read a Lantern */}
      <AnimatePresence>
        {selectedLantern && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
            onClick={() => setSelectedLantern(null)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-amber-500/20 bg-slate-900/95 p-6 shadow-2xl"
            >
              <button
                onClick={() => setSelectedLantern(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <p className="text-xs font-medium tracking-wider text-amber-400 uppercase">
                {selectedLantern.recipient}
              </p>

              <p className="mt-4 text-base leading-relaxed text-slate-100">
                &ldquo;{selectedLantern.message}&rdquo;
              </p>

              <div className="mt-6 rounded-xl border border-amber-400/15 bg-amber-500/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300/90">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Keeper&apos;s Reflection</span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 italic">
                  {selectedLantern.reflection}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                {myIds.includes(selectedLantern.id) ? (
                  <div className="flex items-center gap-2 text-xs text-amber-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Your words have been released
                  </div>
                ) : (
                  <button
                    onClick={() => handleResonate(selectedLantern)}
                    disabled={likedIds.includes(selectedLantern.id)}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                      likedIds.includes(selectedLantern.id)
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        likedIds.includes(selectedLantern.id)
                          ? "fill-amber-400 text-amber-400"
                          : ""
                      }`}
                    />

                    I felt that too ({selectedLantern.resonance})
                  </button>
                )}

                <span className="text-[11px] text-slate-500">
                  unsaid.sky
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Write & Release */}
      <AnimatePresence>
        {isWriting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
            onClick={() => !isSubmitting && setIsWriting(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-amber-500/25 bg-slate-900 p-6 shadow-2xl"
            >
              <button
                onClick={() => !isSubmitting && setIsWriting(false)}
                disabled={isSubmitting}
                className="absolute top-4 right-4 text-slate-400 hover:text-white disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="text-lg font-medium text-amber-100">
                Release your unsaid words
              </h2>

              <div className="mt-3 flex items-center gap-2 text-xs text-amber-300/80">
                <Sparkles className="h-3.5 w-3.5" />
                {freeUsesLeft} free AI{" "}
                {freeUsesLeft === 1 ? "reflection" : "reflections"}
              </div>

              <p className="mt-3 mb-6 text-sm text-slate-400">
                No names, no accounts. Just what your heart never got to say.
              </p>

              {errorMsg && (
                <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {errorMsg}
                </div>
              )}

              <label className="text-sm text-slate-300">
                Who is this for? (No real names)
              </label>

              <input
                type="text"
                maxLength={40}
                placeholder="e.g., To my younger self, To an old friend..."
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                disabled={isSubmitting}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />

              <div className="mt-5 flex items-center justify-between">
                <label className="text-sm text-slate-300">
                  Your message
                </label>

                <span className="text-xs text-slate-500">
                  {message.length}/280
                </span>
              </div>

              <textarea
                rows={4}
                maxLength={280}
                placeholder="Write what you never got to say..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={isSubmitting}
                className="mt-1.5 w-full resize-none rounded-xl border border-slate-700 bg-slate-950/70 p-3.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />

              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => handleRelease(true)}
                  disabled={!message.trim() || isSubmitting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-medium text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Float in Public Sky
                </button>

                <button
                  onClick={() => handleRelease(false)}
                  disabled={!message.trim() || isSubmitting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <Lock className="h-4 w-4" />
                  Release Privately
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Environments Preview */}
      <AnimatePresence>
        {showEnvironments && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
            onClick={() => setShowEnvironments(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-amber-500/20 bg-slate-900 p-6 shadow-2xl"
            >
              <button
                onClick={() => setShowEnvironments(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="text-lg font-medium text-amber-100">
                Sanctuary Environments
              </h2>

              <p className="mt-2 mb-6 text-sm text-slate-400">
                Choose the atmosphere where your words rest.
              </p>

              <div className="space-y-3">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-amber-200">
                      Midnight Lantern Sky
                    </h3>

                    <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[10px] text-amber-300">
                      Active
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    Warm floating lanterns under quiet stars
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-slate-200">
                      Rainy Firefly Forest
                    </h3>

                    <span className="text-xs text-slate-500">
                      Soon
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    Soft rain audio + glowing forest fireflies
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-slate-200">
                      Ocean Bottles at Dusk
                    </h3>

                    <span className="text-xs text-slate-500">
                      Soon
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    Drifting glass bottles on calm night waves
                  </p>
                </div>
              </div>

              <p className="mt-6 text-center text-xs text-slate-500">
                Want a specific environment or feature? Tell me in my TikTok comments!
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </main>
  );
}
