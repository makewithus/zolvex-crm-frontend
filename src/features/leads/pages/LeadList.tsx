import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FilterPopover, FilterState } from '@/components/ui-custom/FilterPopover';
import { useLeads } from '../hooks/useLeads';
import { formatEnumLabel } from '@/lib/utils';
import { DataTable, Column } from '@/components/ui-custom/DataTable';
import { StatusBadge } from '@/components/ui-custom/StatusBadge';
import { PageHeader } from '@/components/ui-custom/PageHeader';
import { PageContainer } from '@/components/ui-custom/PageContainer';
import { Lead } from '../types/lead.types';
import { Button } from '@/components/ui/button';
import { Plus, User, Phone, MapPin, MoreHorizontal, ArrowRight, Activity } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export const LeadList = () => {
  const { data: leadsResponse, isLoading } = useLeads();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status') || '';
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<FilterState>({});

  const effectiveFilters = useMemo<FilterState>(
    () => ({
      ...filters,
      ...(urlStatus && !filters.status ? { status: urlStatus } : {}),
    }),
    [filters, urlStatus]
  );

  const filteredLeads = useMemo(() => {
    const getLatestActivityMs = (lead: Lead) => {
      const base = new Date(lead.created_at).getTime();
      let latest = Number.isFinite(base) ? base : 0;
      if (lead.notes?.length) {
        for (const n of lead.notes) {
          const ts = new Date(n.created_at).getTime();
          if (Number.isFinite(ts) && ts > latest) latest = ts;
        }
      }
      if (lead.history?.length) {
        for (const h of lead.history) {
          const ts = new Date(h.changed_at).getTime();
          if (Number.isFinite(ts) && ts > latest) latest = ts;
        }
      }
      return latest;
    };

    let leads = [...(leadsResponse?.data || [])].sort(
      (a: Lead, b: Lead) => getLatestActivityMs(b) - getLatestActivityMs(a)
    );

    // Apply Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      leads = leads.filter((lead: Lead) =>
        (lead.name && lead.name.toLowerCase().includes(q)) ||
        lead.phone.includes(searchQuery)
      );
    }

    // Apply Filters
    if (effectiveFilters.city_id) leads = leads.filter((l: any) => l.city_id === effectiveFilters.city_id);
    if (effectiveFilters.service_id) leads = leads.filter((l: any) => l.service_id === effectiveFilters.service_id);
    if (effectiveFilters.status) leads = leads.filter((l: any) => l.status === effectiveFilters.status);
    
    if (effectiveFilters.date_from || effectiveFilters.date_to) {
      leads = leads.filter((l: any) => {
        const createdStr = l.history?.find((h: any) => h.to_stage === 'New')?.changed_at || l.created_at;
        if (!createdStr) return true; // keep if no date (fallback)
        const created = new Date(createdStr).getTime();
        
        let pass = true;
        if (effectiveFilters.date_from) {
          pass = pass && created >= new Date(effectiveFilters.date_from).getTime();
        }
        if (effectiveFilters.date_to) {
          const toDate = new Date(effectiveFilters.date_to);
          toDate.setDate(toDate.getDate() + 1); // include the whole day
          pass = pass && created < toDate.getTime();
        }
        return pass;
      });
    }

    return leads;
  }, [leadsResponse, searchQuery, effectiveFilters]);

  const limit = 10;
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / limit));
  const paginatedLeads = filteredLeads.slice((page - 1) * limit, page * limit);

  const columns: Column<Lead>[] = [
    {
      key: 'contact',
      header: 'Prospect',
      cell: (row) => (
        <div className="flex items-center gap-3 py-1">
          <div className="h-9 w-9 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-600 font-bold shadow-sm">
            {row.name ? row.name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-foreground text-sm leading-tight">{row.name || 'Unknown Prospect'}</span>
            <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3" />{row.phone}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      cell: (row) => <StatusBadge status="default" label={formatEnumLabel(row.source)} />,
    },
    {
      key: 'assignment',
      header: 'Assigned To',
      cell: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <User className="h-3.5 w-3.5" />
          <span>{row.assignedTo?.name || (row.assigned_to ? 'Assigned' : 'Unassigned')}</span>
        </div>
      )
    },
    {
      key: 'location',
      header: 'Location',
      cell: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          <span>{row.city?.name || 'N/A'}</span>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Stage',
      cell: (row) => (
        <StatusBadge 
          status={row.status === 'Lost' ? 'error' : row.status === 'Booked' ? 'success' : 'info'} 
          label={formatEnumLabel(row.status)} 
        />
      ),
    },
    { 
      key: 'actions', 
      header: 'Actions', 
      align: 'right', 
      cell: (row) => (
        <div className="flex justify-end gap-2 items-center">
          <Button variant="outline" size="sm" className="hidden md:flex bg-background shadow-sm" onClick={() => navigate(`/leads/${row.id}`)}>
            View Details
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem className="cursor-pointer" onClick={() => navigate(`/leads/${row.id}`)}>
                <Activity className="h-4 w-4 mr-2" /> Pipeline View
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onClick={() => navigate(`/leads/${row.id}/edit`)}>
                <ArrowRight className="h-4 w-4 mr-2" /> Edit Prospect
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )
    }
  ];

  return (
    <PageContainer>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <PageHeader 
          title="Lead Pipeline" 
          description="Manage prospect interactions and conversion tracking." 
        />
        <Button onClick={() => navigate('/leads/new')} className="gap-2 shadow-sm">
          <Plus className="h-4 w-4" /> Add New Lead
        </Button>
      </div>
      
      <DataTable
        columns={columns}
        data={paginatedLeads}
        keyExtractor={(r) => r.id}
        isLoading={isLoading}
        onSearch={(query) => { setSearchQuery(query); setPage(1); }}
        searchPlaceholder="Search leads by name or phone..."
        pagination={{ page, totalPages, onPageChange: setPage }}
        emptyStateTitle="No leads in pipeline"
        emptyStateDescription="Add a prospect to begin the conversion process."
        filterControls={
          <FilterPopover 
            filters={effectiveFilters}
            onFilterChange={f => {
              setFilters(f);
              if (urlStatus) {
                const next = new URLSearchParams(searchParams);
                next.delete('status');
                setSearchParams(next);
              }
              setPage(1);
            }}
            statusOptions={['New', 'Contacted', 'FollowUp', 'Qualified', 'QuotationSent', 'Negotiation', 'Booked', 'Lost']}
          />
        }
      />
    </PageContainer>
  );
};
