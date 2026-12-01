import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useJob, useUpdateJobStatus, useUploadJobPhotos } from '../hooks/useJobs';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { ArrowLeft, Clock, MapPin, User, FileText, Camera, ImageIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAssignableUsers } from '@/features/users/hooks/useUsers';
import { useAssignJob } from '../hooks/useJobs';
import { useCurrentUser } from '@/features/auth/hooks/useAuth';
import { JobChecklistPanel } from '../components/JobChecklistPanel';
import { JobPhotosGallery } from '../components/JobPhotosGallery';

export const JobDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: job, isLoading } = useJob(id!);
  const updateStatus = useUpdateJobStatus();
  const assignJob = useAssignJob();
  const uploadPhotos = useUploadJobPhotos();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [assignedTo, setAssignedTo] = useState('');
  const [selectedPhotoCategory, setSelectedPhotoCategory] = useState<string>('');
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [completionNotes, setCompletionNotes] = useState('Work finished');

  const { data: currentUser } = useCurrentUser();
  const userRole = currentUser?.role?.name || localStorage.getItem('userRole') || '';
  const isFieldStaff = userRole === 'Field Staff';
  const canAssign = userRole === 'Super Admin' || userRole === 'City Manager';
  const { data: usersResponse } = useAssignableUsers(canAssign);

  const defaultCategory = job?.status === 'Arrived' ? 'Before' : 'After';
  const activeCategory = selectedPhotoCategory || defaultCategory;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const formData = new FormData();
      formData.append('category', activeCategory);
      Array.from(e.target.files).forEach((file) => {
        formData.append('photos', file);
      });
      uploadPhotos.mutate({ id: job!.id, formData });
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (isLoading) return <div className="p-6">Loading...</div>;
  if (!job) return <div className="p-6">Job not found</div>;

  // Single-row sticky bottom bar actions for field staff progression
  const renderFieldStaffActions = () => {
    if (!isFieldStaff) return null;

    const primaryBtnClass =
      'w-full sm:w-auto sm:min-w-[170px] h-10 px-6 text-sm font-semibold rounded shadow-none whitespace-nowrap';

    const renderSingleAction = (label: string, onClick: () => void) => (
      <div className="flex justify-end">
        <Button className={primaryBtnClass} onClick={onClick}>
          {label}
        </Button>
      </div>
    );

    const renderUploadAndAction = (
      primaryCategory: 'Before' | 'After',
      actionLabel: string,
      onAction: () => void
    ) => (
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <select
            aria-label="Photo category"
            value={activeCategory}
            onChange={(e) => setSelectedPhotoCategory(e.target.value)}
            className="h-10 rounded border border-input bg-background px-2.5 text-xs font-medium shrink-0"
          >
            <option value={primaryCategory}>{primaryCategory}</option>
            <option value="Inspection">Inspection</option>
            <option value="Other">Other</option>
          </select>
          <input type="file" multiple accept="image/*" className="hidden" ref={fileInputRef} onChange={handlePhotoUpload} />
          <Button
            variant="outline"
            className="flex-1 h-10 border font-semibold rounded shadow-none whitespace-nowrap"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadPhotos.isPending}
          >
            <Camera className="mr-2 h-4 w-4 shrink-0" />
            {uploadPhotos.isPending ? 'Uploading...' : `Upload ${activeCategory} Photos`}
          </Button>
        </div>
        <Button className={primaryBtnClass} onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    );

    if (job.status === 'Assigned' || (job.status === 'Pending' && Boolean(job.assigned_user_id))) {
      return renderSingleAction('Accept Job', () =>
        updateStatus.mutate({ id: job.id, data: { status: 'Accepted' } })
      );
    }
    if (job.status === 'Accepted') {
      return renderSingleAction('Start Travel', () =>
        updateStatus.mutate({ id: job.id, data: { status: 'Travelling' } })
      );
    }
    if (job.status === 'Travelling') {
      return renderSingleAction('I Have Arrived', () =>
        updateStatus.mutate(
          { id: job.id, data: { status: 'Arrived' } },
          { onSuccess: () => setSelectedPhotoCategory('') }
        )
      );
    }
    if (job.status === 'Arrived') {
      return renderUploadAndAction('Before', 'Start Work', () =>
        updateStatus.mutate(
          { id: job.id, data: { status: 'Started' } },
          { onSuccess: () => setSelectedPhotoCategory('') }
        )
      );
    }
    if (job.status === 'Started') {
      return renderUploadAndAction('After', 'Complete Job', () => setIsCompleteOpen(true));
    }
    return null;
  };

  const fieldStaffActions = renderFieldStaffActions();

  return (
    <div className={isFieldStaff ? "min-h-screen bg-slate-50 pb-6" : "p-6 max-w-5xl mx-auto"}>
      
      {/* Header */}
      <div className={isFieldStaff ? "bg-white px-4 py-4 border-b flex items-center gap-4 sticky top-0 z-10" : "flex items-center gap-4 mb-6"}>
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className={isFieldStaff ? "h-9 w-9 bg-slate-100 rounded" : ""}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">{job.job_id}</h1>
          <p className="text-sm text-muted-foreground">{job.booking?.service_name}</p>
        </div>
        <div className="ml-auto">
          <Badge className="text-sm px-3 py-1 rounded">{job.status}</Badge>
        </div>
      </div>

      <div className={isFieldStaff ? "p-4 space-y-4" : "grid grid-cols-1 md:grid-cols-3 gap-6"}>
        
        {/* Main Info */}
        <div className={`space-y-6 ${isFieldStaff ? '' : 'md:col-span-2'}`}>
          <div className="bg-white rounded p-5 shadow-none border">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2"><MapPin className="text-primary h-5 w-5"/> Location</h3>
            <p className="font-medium">{job.booking?.customer_name}</p>
            <p className="text-slate-600 mt-1">{job.booking?.address_line_1}, {job.booking?.area}</p>
            <p className="text-slate-600">{job.booking?.city_name}, {job.booking?.postal_code}</p>
            <div className="mt-4 pt-4 border-t">
               <a href={`tel:${job.booking?.customer_phone}`} className="text-primary font-medium hover:underline flex items-center gap-2">
                 📞 {job.booking?.customer_phone}
               </a>
            </div>
          </div>

          <div className="bg-white rounded p-5 shadow-none border">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2"><Clock className="text-primary h-5 w-5"/> Timeline</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500">Scheduled</p>
                <p className="font-medium">{format(new Date(job.scheduled_start), 'MMM dd, h:mm a')}</p>
              </div>
              <div>
                <p className="text-slate-500">Duration</p>
                <p className="font-medium">{job.estimated_duration_minutes} min</p>
              </div>
              {job.actual_start && (
                <div>
                  <p className="text-slate-500">Started</p>
                  <p className="font-medium">{format(new Date(job.actual_start), 'h:mm a')}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded p-5 shadow-none border">
             <h3 className="font-semibold mb-3 flex items-center gap-2"><ImageIcon className="text-primary h-5 w-5"/> Photos</h3>
             <JobPhotosGallery media={job.media} />
          </div>

          <div className="bg-white rounded p-5 shadow-none border">
             <h3 className="font-semibold mb-3 flex items-center gap-2"><FileText className="text-primary h-5 w-5"/> Notes</h3>
             {job.internal_notes ? <p className="text-sm">{job.internal_notes}</p> : <p className="text-sm text-slate-500 italic">No notes provided</p>}
          </div>
        </div>

        {/* Sidebar / Secondary Info */}
        <div className="space-y-6">
          {canAssign && (
            <div className="bg-white rounded p-5 shadow-none border">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><User className="text-primary h-5 w-5"/> Assignment</h3>
              {job.assignedUser ? (
                <div>
                  <p className="font-medium">{job.assignedUser.name}</p>
                  <p className="text-sm text-slate-500">{job.assignedUser.phone}</p>
                  <Button
                    variant="link"
                    className="p-0 h-auto mt-2 text-primary"
                    onClick={() => {
                      setAssignedTo(job.assigned_user_id || '');
                      setIsAssignOpen(true);
                    }}
                  >
                    Reassign
                  </Button>
                </div>
              ) : (
                <div>
                  <p className="text-slate-500 italic mb-2">Unassigned</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAssignedTo('');
                      setIsAssignOpen(true);
                    }}
                  >
                    Assign Technician
                  </Button>
                </div>
              )}

              <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
                <DialogContent>
                  <DialogHeader><DialogTitle>Assign Technician</DialogTitle></DialogHeader>
                  <div className="space-y-4 py-4">
                    <select className="flex h-10 w-full rounded border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" value={assignedTo} onChange={e => setAssignedTo(e.target.value)}>
                      <option value="">Select Technician...</option>
                      {job.assigned_user_id &&
                        job.assignedUser &&
                        !usersResponse?.data?.some(
                          (u) =>
                            u.id === job.assigned_user_id &&
                            (u.role?.name === 'Field Staff' || u.role?.name === 'Technician')
                        ) && (
                          <option value={job.assigned_user_id}>{job.assignedUser.name}</option>
                        )}
                      {usersResponse?.data?.filter((u) => u.role?.name === 'Field Staff' || u.role?.name === 'Technician').map((u) => (
                        <option key={u.id} value={u.id}>{u.name} ({u.role?.name || 'User'})</option>
                      ))}
                    </select>
                    <Button 
                      onClick={() => assignJob.mutate({ id: job.id, data: { assigned_user_id: assignedTo } }, { onSuccess: () => setIsAssignOpen(false) })} 
                      disabled={!assignedTo || assignJob.isPending} 
                      className="w-full rounded"
                    >
                      Confirm Assignment
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
          
          <JobChecklistPanel 
            jobId={job.id} 
            canApply={canAssign} 
            isFieldStaff={isFieldStaff || canAssign} 
          />
        </div>

      </div>

      {/* Sticky Bottom Actions for Field Staff */}
      {fieldStaffActions && (
        <div className="sticky bottom-0 z-20 mt-6 mx-4 md:mx-0 bg-white/95 backdrop-blur border-t md:border md:rounded-lg p-3 sm:p-4 shadow-sm">
          {fieldStaffActions}
        </div>
      )}

      <Dialog open={isCompleteOpen} onOpenChange={setIsCompleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Job {job.job_id}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-sm font-medium text-slate-700 block">Completion Notes</label>
            <textarea
              rows={3}
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
              placeholder="Summarize work completed, parts replaced, or observations..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCompleteOpen(false)}>Cancel</Button>
            <Button
              disabled={!completionNotes.trim() || updateStatus.isPending}
              onClick={() => {
                updateStatus.mutate(
                  { id: job.id, data: { status: 'Completed', completionNotes: completionNotes.trim() } },
                  { onSuccess: () => setIsCompleteOpen(false) }
                );
              }}
            >
              {updateStatus.isPending ? 'Completing...' : 'Confirm Completion'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
