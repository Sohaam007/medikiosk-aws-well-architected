import { Star, ShieldCheck, CheckCircle2, MessageSquare } from 'lucide-react';
import type { ReviewItem } from '../../../data/medivoyage/seedData';

interface ReviewCardProps {
  review: ReviewItem;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-md hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Header: Patient & Corridor Flag */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-950 text-white font-extrabold text-sm">
              {review.patientName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-bold text-zinc-950 text-sm">
                <span>{review.patientName}</span>
                {review.isVerified && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 border border-emerald-200" title="Verified Medical Traveler">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    <span>Verified</span>
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
                <span>{review.patientFlag} {review.patientCountry}</span>
                <span>→</span>
                <span>{review.destinationFlag} {review.destinationCountry}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-zinc-100 border border-zinc-200 px-2 py-1 rounded-xl text-zinc-950 font-extrabold text-xs">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            <span>{review.ratingOverall}.0</span>
          </div>
        </div>

        {/* Treatment & Hospital */}
        <div className="text-xs text-zinc-600 font-medium mb-3">
          <span className="text-zinc-950 font-bold">{review.treatmentTitle}</span>
          <span className="text-zinc-400"> @ </span>
          <span className="text-zinc-800 font-semibold">{review.hospitalName}</span>
        </div>

        {/* 4-Axis Rating Breakdown */}
        <div className="grid grid-cols-4 gap-1.5 py-2.5 px-3 rounded-2xl bg-zinc-50 border border-zinc-200 text-center mb-4">
          <div>
            <span className="text-[10px] text-zinc-400 block">Treatment</span>
            <span className="text-xs font-bold text-zinc-900">{review.ratingTreatment}/5</span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block">Facilities</span>
            <span className="text-xs font-bold text-zinc-900">{review.ratingFacilities}/5</span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block">Communication</span>
            <span className="text-xs font-bold text-zinc-900">{review.ratingCommunication}/5</span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 block">Value</span>
            <span className="text-xs font-bold text-zinc-900">{review.ratingValue}/5</span>
          </div>
        </div>

        {/* Title & Review Content */}
        <h4 className="text-sm font-bold text-zinc-950 mb-1.5">
          "{review.title}"
        </h4>
        <p className="text-xs text-zinc-600 leading-relaxed italic">
          {review.content}
        </p>

        {/* Optional Provider Response */}
        {review.providerResponse && (
          <div className="mt-4 rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-xs text-zinc-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-zinc-950 text-[11px]">
              <MessageSquare className="h-3 w-3 text-zinc-900" />
              <span>Response from Hospital:</span>
            </div>
            <p className="italic text-[11px] text-zinc-700">{review.providerResponse}</p>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400">
        <span>Reviewed on {review.date}</span>
        <span className="flex items-center gap-1 text-emerald-700 font-medium">
          <ShieldCheck className="h-3.5 w-3.5" /> Post-Discharge Verified
        </span>
      </div>
    </div>
  );
}
