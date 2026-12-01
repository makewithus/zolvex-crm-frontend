import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { JobMedia } from '../types/job.types';

interface JobPhotosGalleryProps {
  media?: JobMedia[];
  compact?: boolean;
  emptyText?: string;
}

const PHOTO_SECTION_STYLES: Record<string, { badge: string; label: string; empty: string }> = {
  Before: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    label: 'Before Photos',
    empty: 'No before photos uploaded',
  },
  After: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    label: 'After Photos',
    empty: 'No after photos uploaded',
  },
  Inspection: {
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    label: 'Inspection Photos',
    empty: 'No inspection photos',
  },
  Other: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    label: 'Other Photos',
    empty: 'No other photos',
  },
};

/**
 * Renders job photos grouped by category (Before, After, Inspection, Other)
 * so Before and After service evidence are always clearly separated.
 */
export const JobPhotosGallery = ({
  media = [],
  compact = false,
  emptyText = 'No photos uploaded',
}: JobPhotosGalleryProps) => {
  if (media.length === 0) {
    return <p className="text-sm text-slate-500 italic">{emptyText}</p>;
  }

  const grouped: Record<'Before' | 'After' | 'Inspection' | 'Other', JobMedia[]> = {
    Before: [],
    After: [],
    Inspection: [],
    Other: [],
  };

  for (const item of media) {
    if (item.category === 'Before' || item.category === 'After' || item.category === 'Inspection') {
      grouped[item.category].push(item);
    } else {
      grouped.Other.push(item);
    }
  }

  const renderSection = (key: 'Before' | 'After' | 'Inspection' | 'Other') => {
    const items = grouped[key];
    const style = PHOTO_SECTION_STYLES[key];
    const thumbHeight = compact ? 'h-24' : 'h-32';

    return (
      <div key={key} className="rounded-md border border-slate-200 bg-slate-50/50 p-3">
        <div className="flex items-center justify-between mb-2.5">
          <Badge variant="outline" className={`text-xs font-semibold ${style.badge}`}>
            {style.label}
          </Badge>
          <span className="text-xs text-slate-500 font-medium">{items.length}</span>
        </div>

        {items.length === 0 ? (
          <div className="flex items-center justify-center rounded border border-dashed border-slate-200 bg-white py-5 px-3 text-center">
            <p className="text-xs text-slate-400 italic">{style.empty}</p>
          </div>
        ) : (
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
            {items.map((m) => (
              <a
                key={m.id}
                href={m.url}
                target="_blank"
                rel="noreferrer"
                className="group block overflow-hidden rounded border border-slate-200 bg-white hover:border-primary/50 transition-colors"
              >
                <img
                  src={m.url}
                  alt={`${style.label} preview`}
                  className={`w-full ${thumbHeight} object-cover group-hover:scale-[1.02] transition-transform`}
                />
                {m.uploaded_at && (
                  <div className="px-2 py-1 text-[10px] text-slate-500 border-t border-slate-100 truncate">
                    {format(new Date(m.uploaded_at), 'dd MMM, h:mm a')}
                  </div>
                )}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {renderSection('Before')}
        {renderSection('After')}
      </div>

      {grouped.Inspection.length > 0 && renderSection('Inspection')}
      {grouped.Other.length > 0 && renderSection('Other')}
    </div>
  );
};

