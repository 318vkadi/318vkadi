import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Activity } from 'lucide-react';
import type { DRSReviewData } from '../game/types';
import { soundEngine } from '../game/audio';

interface DRSModalProps {
  review: DRSReviewData;
  onComplete: (finalDecision: 'OUT' | 'NOT_OUT', retainedReview: boolean) => void;
}

export const DRSModal: React.FC<DRSModalProps> = ({ review, onComplete }) => {
  const [step, setStep] = useState<'ULTRAEDGE' | 'HAWKEYE' | 'VERDICT'>('ULTRAEDGE');

  useEffect(() => {
    const t1 = window.setTimeout(() => setStep('HAWKEYE'), 1400);
    const t2 = window.setTimeout(() => {
      setStep('VERDICT');
      soundEngine.playDRSChime(review.finalDecision === 'OUT');
    }, 2800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [review]);

  const overturned = review.finalDecision !== review.onFieldDecision;
  const retained = overturned || review.isUmpiresCall;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-[#0e1b14] border border-[#eab826]/45 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-[#eab826] leading-none">
              Third Umpire · DRS Review
            </h2>
            <p className="text-xs text-white/75 mt-1">
              {review.appealType === 'CAUGHT_BEHIND' ? 'Caught Behind Appeal' : 'LBW Ball Tracking'} ·{' '}
              On-Field: <strong>{review.onFieldDecision.replace('_', ' ')}</strong>
            </p>
          </div>
          <span className="text-xs font-mono-num text-white/70">
            {step === 'ULTRAEDGE' ? '1 / 3' : step === 'HAWKEYE' ? '2 / 3' : '3 / 3'}
          </span>
        </div>

        {/* UltraEdge Audio Spike Panel */}
        <div className="rounded-xl bg-[#08100c] border border-white/10 p-3 mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-white/85">
              <Activity className="w-3.5 h-3.5 text-[#34d399]" />
              UltraEdge Audio
            </span>
            <span
              className={`text-xs font-bold ${
                review.ultraEdgeSpike ? 'text-[#f43f5e]' : 'text-[#34d399]'
              }`}
            >
              {review.ultraEdgeSpike ? 'SPIKE DETECTED' : 'FLAT LINE — NO EDGE'}
            </span>
          </div>
          <svg viewBox="0 0 400 72" className="w-full h-14">
            <line x1="0" y1="36" x2="400" y2="36" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            <polyline
              fill="none"
              stroke={review.ultraEdgeSpike ? '#f43f5e' : '#34d399'}
              strokeWidth="2.5"
              points={review.spikeSeries
                .map((v, i) => `${(i / (review.spikeSeries.length - 1)) * 400},${36 - v * 28}`)
                .join(' ')}
            />
          </svg>
        </div>

        {/* Hawk-Eye 2D Pitch Tracking */}
        {step !== 'ULTRAEDGE' && (
          <div className="rounded-xl bg-[#08100c] border border-white/10 p-3 mb-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-white/85">Hawk-Eye Ball Tracking</span>
              <div className="flex items-center gap-3 text-[11px] text-white/75">
                <span>Pitch: <strong className="text-white">{review.pitching.replace('_', ' ')}</strong></span>
                <span>Impact: <strong className="text-white">{review.impact.replace('_', ' ')}</strong></span>
                <span>
                  Wickets:{' '}
                  <strong
                    className={
                      review.wickets === 'HITTING'
                        ? 'text-rose-400'
                        : review.wickets === 'UMPIRES_CALL'
                          ? 'text-[#eab826]'
                          : 'text-emerald-400'
                    }
                  >
                    {review.wickets.replace('_', ' ')}
                  </strong>
                </span>
              </div>
            </div>

            <svg viewBox="0 0 360 155" className="w-full h-36 rounded-lg bg-[#163621]">
              {/* Pitch surface */}
              <polygon points="120,14 240,14 315,148 45,148" fill="#c7a978" opacity="0.88" />
              {/* Wicket line guide */}
              <rect x="163" y="14" width="34" height="134" fill="rgba(234,184,38,0.12)" stroke="rgba(234,184,38,0.35)" strokeDasharray="4 4" />
              {/* Far stumps */}
              <line x1="168" y1="20" x2="168" y2="54" stroke="#f6f3ea" strokeWidth="3.5" />
              <line x1="180" y1="20" x2="180" y2="54" stroke="#f6f3ea" strokeWidth="3.5" />
              <line x1="192" y1="20" x2="192" y2="54" stroke="#f6f3ea" strokeWidth="3.5" />

              {/* Tracked trajectory */}
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                points={review.ballPath
                  .map((pt) => `${180 + pt.x * 110},${140 - pt.y * 92 - pt.z * 14}`)
                  .join(' ')}
              />
              {/* Projected path into stumps */}
              <polyline
                fill="none"
                stroke={review.wickets === 'HITTING' ? '#f43f5e' : review.wickets === 'UMPIRES_CALL' ? '#eab826' : '#34d399'}
                strokeWidth="3.5"
                strokeDasharray="6 4"
                points={review.projectedPath
                  .map((pt) => `${180 + pt.x * 110},${140 - pt.y * 92 - pt.z * 14}`)
                  .join(' ')}
              />
              {/* Bounce dot */}
              {review.ballPath[8] && (
                <circle
                  cx={180 + review.ballPath[8].x * 110}
                  cy={140 - review.ballPath[8].y * 92 - review.ballPath[8].z * 14}
                  r="5"
                  fill="#eab826"
                  stroke="#fff"
                  strokeWidth="1.5"
                />
              )}
            </svg>
          </div>
        )}

        {/* Final Verdict */}
        {step === 'VERDICT' ? (
          <div className="flex flex-col items-center gap-3 pt-1">
            <div
              className={`w-full rounded-xl py-3 px-4 flex items-center justify-center gap-2.5 font-display text-4xl font-extrabold tracking-wide ${
                review.finalDecision === 'OUT'
                  ? 'bg-rose-600/20 border border-rose-500 text-rose-400'
                  : 'bg-emerald-600/20 border border-emerald-500 text-emerald-400'
              }`}
            >
              {review.finalDecision === 'OUT' ? (
                <XCircle className="w-8 h-8" />
              ) : (
                <CheckCircle2 className="w-8 h-8" />
              )}
              <span>{review.finalDecision.replace('_', ' ')}</span>
              {review.isUmpiresCall && (
                <span className="text-lg text-[#eab826] ml-1">(Umpire&apos;s Call)</span>
              )}
            </div>

            <p className="text-xs text-white/75">
              {overturned
                ? 'Decision overturned! Review retained.'
                : retained
                  ? "Umpire's Call — original decision stands, review retained."
                  : 'Original decision upheld — review lost.'}
            </p>

            <button
              type="button"
              onClick={() => onComplete(review.finalDecision, retained)}
              className="mt-1 px-7 py-2.5 rounded-xl bg-[#eab826] hover:bg-[#f2c643] text-[#111a14] font-display text-xl font-extrabold tracking-wide cursor-pointer"
            >
              Return to Match
            </button>
          </div>
        ) : (
          <div className="text-center text-sm text-white/75 py-2">
            {step === 'ULTRAEDGE' ? 'Analyzing sound wave for glove or bat edge...' : 'Projecting ball trajectory to stumps...'}
          </div>
        )}
      </div>
    </div>
  );
};
