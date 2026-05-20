import {
  Card,
  Typography,
  Button,
  Input,
  Chip,
  IconButton,
  Drawer,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Select,
  Option,
  Textarea,
  Badge,
  Menu,
  MenuHandler,
  MenuList,
  MenuItem,
  Switch
} from "@material-tailwind/react";
import { useState, useEffect } from "react";
import { API_BASE_URL } from "../services/api";

const statusColors = {
  "Open": "blue",
  "In Progress": "orange", 
  "Resolved": "green"
};

const priorityColors = {
  "Low": "green",
  "Medium": "blue",
  "High": "orange",
  "Critical": "red"
};

const complaintTypeLabels = {
  "app-issue": "App Issue",
  "device-issue": "Device Issue", 
  "payment": "Payment",
  "billing": "Billing",
  "technical": "Technical",
  "other": "Other"
};

// Utility function to calculate days between ticket creation and resolution/current date
const calculateDueDays = (ticket) => {
  const createdDate = new Date(ticket.createdAt);
  const endDate = ticket.status === 'Resolved' && ticket.resolvedAt 
    ? new Date(ticket.resolvedAt) 
    : new Date();
  
  const diffTime = Math.abs(endDate - createdDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays;
};

// Utility function to format due date display
const formatDueDays = (ticket) => {
  const days = calculateDueDays(ticket);
  const status = ticket.status;
  
  if (status === 'Resolved') {
    return `${days} day${days !== 1 ? 's' : ''} (Resolved)`;
  } else {
    return `${days} day${days !== 1 ? 's' : ''} (Open)`;
  }
};

export default function SuperadminSupportManagement() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [complaintTypeFilter, setComplaintTypeFilter] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [stats, setStats] = useState({ open: 0, inProgress: 0, resolved: 0, total: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  // Form states
  const [updateForm, setUpdateForm] = useState({
    status: "",
    priority: "",
    assignedTo: "",
    resolution: "",
    internalNote: ""
  });
  const [noteForm, setNoteForm] = useState({ note: "" });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [noteLoading, setNoteLoading] = useState(false);

  // Fetch tickets
  const fetchTickets = async () => {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("superadminToken");
    
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        sortBy,
        sortOrder
      });
      
      if (search) params.append("search", search);
      if (statusFilter) params.append("status", statusFilter);
      if (priorityFilter) params.append("priority", priorityFilter);
      if (complaintTypeFilter) params.append("complaintType", complaintTypeFilter);

      const response = await fetch(`${API_BASE_URL}/superadmin/support-tickets?${params}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
      });

      const data = await response.json();
      
      if (data.success) {
        setTickets(data.data.tickets);
        setStats(data.data.stats);
        setTotalPages(data.data.pagination.totalPages);
      } else {
        setError(data.message || "Failed to fetch tickets");
      }
    } catch (err) {
      setError("Failed to fetch support tickets");
      console.error("Error fetching tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch ticket details
  const fetchTicketDetails = async (ticketId) => {
    const token = localStorage.getItem("superadminToken");
    
    try {
      const response = await fetch(`${API_BASE_URL}/superadmin/support-tickets/${ticketId}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
      });

      const data = await response.json();
      
      if (data.success) {
        setSelectedTicket(data.data.ticket);
      } else {
        setError(data.message || "Failed to fetch ticket details");
      }
    } catch (err) {
      setError("Failed to fetch ticket details");
      console.error("Error fetching ticket details:", err);
    }
  };

  // Update ticket
  const updateTicket = async () => {
    if (!selectedTicket) return;
    
    setUpdateLoading(true);
    const token = localStorage.getItem("superadminToken");
    
    try {
      // Filter out empty string values
      const updateData = {};
      Object.keys(updateForm).forEach(key => {
        if (updateForm[key] && updateForm[key].trim() !== "") {
          updateData[key] = updateForm[key].trim();
        }
      });

      const response = await fetch(`${API_BASE_URL}/superadmin/support-tickets/${selectedTicket._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
        body: JSON.stringify(updateData),
      });

      const data = await response.json();
      
      if (data.success) {
        setSelectedTicket(data.data.ticket);
        setUpdateDialogOpen(false);
        setUpdateForm({
          status: "",
          priority: "",
          assignedTo: "",
          resolution: "",
          internalNote: ""
        });
        fetchTickets(); // Refresh the list
      } else {
        setError(data.message || "Failed to update ticket");
      }
    } catch (err) {
      setError("Failed to update ticket");
      console.error("Error updating ticket:", err);
    } finally {
      setUpdateLoading(false);
    }
  };

  // Add internal note
  const addInternalNote = async () => {
    if (!selectedTicket || !noteForm.note.trim()) return;
    
    setNoteLoading(true);
    const token = localStorage.getItem("superadminToken");
    
    try {
      const response = await fetch(`${API_BASE_URL}/superadmin/support-tickets/${selectedTicket._id}/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
        body: JSON.stringify(noteForm),
      });

      const data = await response.json();
      
      if (data.success) {
        setSelectedTicket(data.data.ticket);
        setNoteDialogOpen(false);
        setNoteForm({ note: "" });
      } else {
        setError(data.message || "Failed to add note");
      }
    } catch (err) {
      setError("Failed to add note");
      console.error("Error adding note:", err);
    } finally {
      setNoteLoading(false);
    }
  };

  // Delete ticket
  const deleteTicket = async (ticketId) => {
    if (!confirm("Are you sure you want to delete this ticket? This action cannot be undone.")) {
      return;
    }
    
    const token = localStorage.getItem("superadminToken");
    
    try {
      const response = await fetch(`${API_BASE_URL}/superadmin/support-tickets/${ticketId}`, {
        method: "DELETE",
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
      });

      const data = await response.json();
      
      if (data.success) {
        fetchTickets(); // Refresh the list
        if (selectedTicket && selectedTicket._id === ticketId) {
          setFlyoutOpen(false);
          setSelectedTicket(null);
        }
      } else {
        setError(data.message || "Failed to delete ticket");
      }
    } catch (err) {
      setError("Failed to delete ticket");
      console.error("Error deleting ticket:", err);
    }
  };

  const openTicketDetails = (ticket) => {
    setSelectedTicket(ticket);
    setFlyoutOpen(true);
    fetchTicketDetails(ticket._id);
  };

  const openUpdateDialog = () => {
    setUpdateForm({
      status: selectedTicket?.status || "",
      priority: selectedTicket?.priority || "",
      assignedTo: selectedTicket?.assignedTo?._id || "",
      resolution: selectedTicket?.resolution || "",
      internalNote: ""
    });
    setUpdateDialogOpen(true);
  };

  const openNoteDialog = () => {
    setNoteForm({ note: "" });
    setNoteDialogOpen(true);
  };

  useEffect(() => {
    fetchTickets();
  }, [page, search, statusFilter, priorityFilter, complaintTypeFilter, sortBy, sortOrder]);

  const filteredStats = stats || { open: 0, inProgress: 0, resolved: 0, total: 0 };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Total Tickets</Typography>
              <Typography variant="h4" className="font-bold text-blue-600">
                {filteredStats.total}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-blue-600 text-xl">📋</span>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Open</Typography>
              <Typography variant="h4" className="font-bold text-blue-600">
                {filteredStats.open}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-blue-600 text-xl">🔓</span>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">In Progress</Typography>
              <Typography variant="h4" className="font-bold text-orange-600">
                {filteredStats.inProgress}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <span className="text-orange-600 text-xl">⚡</span>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Typography variant="small" className="text-gray-600">Resolved</Typography>
              <Typography variant="h4" className="font-bold text-green-600">
                {filteredStats.resolved}
              </Typography>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-green-600 text-xl">✅</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Input
            label="Search tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full"
          />
          
          <Select
            label="Status"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val || "")}
          >
            <Option value="">All Status</Option>
            <Option value="Open">Open</Option>
            <Option value="In Progress">In Progress</Option>
            <Option value="Resolved">Resolved</Option>
          </Select>
          
          <Select
            label="Priority"
            value={priorityFilter}
            onChange={(val) => setPriorityFilter(val || "")}
          >
            <Option value="">All Priorities</Option>
            <Option value="Low">Low</Option>
            <Option value="Medium">Medium</Option>
            <Option value="High">High</Option>
            <Option value="Critical">Critical</Option>
          </Select>
          
          <Select
            label="Type"
            value={complaintTypeFilter}
            onChange={(val) => setComplaintTypeFilter(val || "")}
          >
            <Option value="">All Types</Option>
            <Option value="app-issue">App Issue</Option>
            <Option value="device-issue">Device Issue</Option>
            <Option value="payment">Payment</Option>
            <Option value="billing">Billing</Option>
            <Option value="technical">Technical</Option>
            <Option value="other">Other</Option>
          </Select>
          
          <Select
            label="Sort By"
            value={`${sortBy}-${sortOrder}`}
            onChange={(val) => {
              const [field, order] = val.split('-');
              setSortBy(field);
              setSortOrder(order);
            }}
          >
            <Option value="createdAt-desc">Newest First</Option>
            <Option value="createdAt-asc">Oldest First</Option>
            <Option value="priority-desc">High Priority First</Option>
            <Option value="status-asc">Status A-Z</Option>
          </Select>
        </div>
      </Card>

      {/* Tickets Table */}
      <Card className="overflow-x-auto shadow-lg rounded-2xl">
        <table className="min-w-full bg-white rounded-2xl">
          <thead className="sticky top-0 z-10 bg-white border-b border-gray-200">
            <tr>
              <th className="py-4 px-4 text-sm font-semibold text-gray-700 text-left">Ticket #</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Account</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Subject</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Type</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Status</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Priority</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Contact</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Created</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Due Date</th>
              <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="text-center py-8 text-gray-400">Loading tickets...</td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={10} className="text-center py-8 text-red-400">{error}</td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-8 text-gray-400">No tickets found.</td>
              </tr>
            ) : (
              tickets.map((ticket, idx) => (
                <tr
                  key={ticket._id}
                  className={`border-b border-gray-100 transition ${
                    idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'
                  } hover:bg-blue-50`}
                >
                  <td className="py-4 px-4 font-medium text-gray-900">
                    <button
                      className="text-blue-700 hover:underline hover:text-blue-900 transition font-semibold"
                      onClick={() => openTicketDetails(ticket)}
                    >
                      {ticket.ticketNumber}
                    </button>
                  </td>
                  <td className="py-4 px-3">
                    <div>
                      <Typography variant="small" className="font-medium">
                        {ticket.accountId?.accountName || "N/A"}
                      </Typography>
                      <Typography variant="small" className="text-gray-500">
                        {ticket.accountId?.primaryContactName || ""}
                      </Typography>
                    </div>
                  </td>
                  <td className="py-4 px-3">
                    <Typography variant="small" className="font-medium line-clamp-2">
                      {ticket.subject}
                    </Typography>
                  </td>
                  <td className="py-4 px-3">
                    <Chip
                      value={complaintTypeLabels[ticket.complaintType] || ticket.complaintType}
                      size="sm"
                      className="text-xs px-2 py-0.5 font-medium"
                      color="gray"
                    />
                  </td>
                  <td className="py-4 px-3">
                    <Chip
                      value={ticket.status}
                      color={statusColors[ticket.status] || "gray"}
                      size="sm"
                      className="text-xs px-2 py-0.5 font-medium"
                    />
                  </td>
                  <td className="py-4 px-3">
                    <Chip
                      value={ticket.priority || "Medium"}
                      color={priorityColors[ticket.priority] || "blue"}
                      size="sm"
                      className="text-xs px-2 py-0.5 font-medium"
                    />
                  </td>
                  <td className="py-4 px-3">
                    <div>
                      <Typography variant="small" className="font-medium">
                        {ticket.contactName}
                      </Typography>
                      <Typography variant="small" className="text-gray-500">
                        {ticket.email}
                      </Typography>
                    </div>
                  </td>
                  <td className="py-4 px-3 text-sm text-gray-500">
                    {new Date(ticket.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-4 px-3">
                    <div className="text-sm">
                      <Typography variant="small" className={`font-medium ${
                        ticket.status === 'Resolved' ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        {calculateDueDays(ticket)} day{calculateDueDays(ticket) !== 1 ? 's' : ''}
                      </Typography>
                      <Typography variant="small" className="text-gray-500 text-xs">
                        {ticket.status === 'Resolved' ? 'To resolve' : 'Since creation'}
                      </Typography>
                    </div>
                  </td>
                  <td className="py-4 px-3">
                    <Menu placement="left-start">
                      <MenuHandler>
                        <IconButton variant="text" size="sm" color="blue-gray">
                          <span className="text-xl">⋮</span>
                        </IconButton>
                      </MenuHandler>
                      <MenuList>
                        <MenuItem onClick={() => openTicketDetails(ticket)}>
                          View Details
                        </MenuItem>
                        <MenuItem onClick={() => {
                          setSelectedTicket(ticket);
                          openUpdateDialog();
                        }}>
                          Update Ticket
                        </MenuItem>
                        <MenuItem onClick={() => {
                          setSelectedTicket(ticket);
                          openNoteDialog();
                        }}>
                          Add Note
                        </MenuItem>
                        <MenuItem onClick={() => deleteTicket(ticket._id)} className="text-red-600">
                          Delete Ticket
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Typography variant="small" className="text-gray-600">
            Page {page} of {totalPages}
          </Typography>
          <div className="flex gap-2">
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Ticket Details Drawer */}
      <Drawer
        open={flyoutOpen}
        onClose={() => setFlyoutOpen(false)}
        placement="right"
        size={700}
        className="p-0"
      >
        <div className="flex items-center justify-between bg-gray-100 px-6 py-4 border-b sticky top-0 z-10">
          <Typography variant="h5" className="font-bold">
            {selectedTicket?.ticketNumber || "Ticket Details"}
          </Typography>
          <IconButton
            variant="text"
            color="blue-gray"
            onClick={() => setFlyoutOpen(false)}
          >
            <span className="text-2xl">×</span>
          </IconButton>
        </div>
        
        <div className="px-6 py-4 space-y-6 overflow-y-auto max-h-[calc(100vh-64px)]">
          {!selectedTicket ? (
            <div className="text-center py-8 text-gray-400">Loading...</div>
          ) : (
            <>
              {/* Ticket Header */}
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <Typography variant="h6" className="font-bold">
                    {selectedTicket.subject}
                  </Typography>
                  <div className="flex gap-2">
                    <Chip
                      value={selectedTicket.status}
                      color={statusColors[selectedTicket.status] || "gray"}
                      size="sm"
                    />
                    <Chip
                      value={selectedTicket.priority || "Medium"}
                      color={priorityColors[selectedTicket.priority] || "blue"}
                      size="sm"
                    />
                    <Chip
                      value={complaintTypeLabels[selectedTicket.complaintType] || selectedTicket.complaintType}
                      color="gray"
                      size="sm"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={openUpdateDialog}>
                    Update
                  </Button>
                  <Button size="sm" variant="outlined" onClick={openNoteDialog}>
                    Add Note
                  </Button>
                </div>
              </div>

              {/* Customer Information */}
              <Card className="p-4">
                <Typography variant="h6" className="font-bold mb-3">Customer Information</Typography>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Typography variant="small" className="text-gray-600">Account</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedTicket.accountId?.accountName || "N/A"}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Contact Name</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedTicket.contactName}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Email</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedTicket.email}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Phone</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedTicket.contactNumber}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Vehicle Number</Typography>
                    <Typography variant="small" className="font-medium">
                      {selectedTicket.vehicleNumber || "N/A"}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Created</Typography>
                    <Typography variant="small" className="font-medium">
                      {new Date(selectedTicket.createdAt).toLocaleString()}
                    </Typography>
                  </div>
                  <div>
                    <Typography variant="small" className="text-gray-600">Due Date</Typography>
                    <Typography variant="small" className={`font-medium ${
                      selectedTicket.status === 'Resolved' ? 'text-green-600' : 'text-orange-600'
                    }`}>
                      {calculateDueDays(selectedTicket)} day{calculateDueDays(selectedTicket) !== 1 ? 's' : ''} 
                      {selectedTicket.status === 'Resolved' ? ' (resolved)' : ' (pending)'}
                    </Typography>
                  </div>
                </div>
              </Card>

              {/* Description */}
              <Card className="p-4">
                <Typography variant="h6" className="font-bold mb-3">Description</Typography>
                <Typography variant="small" className="text-gray-700 whitespace-pre-wrap">
                  {selectedTicket.description}
                </Typography>
              </Card>

              {/* Assignment & Resolution */}
              {(selectedTicket.assignedTo || selectedTicket.resolution) && (
                <Card className="p-4">
                  <Typography variant="h6" className="font-bold mb-3">Assignment & Resolution</Typography>
                  {selectedTicket.assignedTo && (
                    <div className="mb-3">
                      <Typography variant="small" className="text-gray-600">Assigned To</Typography>
                      <Typography variant="small" className="font-medium">
                        {selectedTicket.assignedTo.userName} ({selectedTicket.assignedTo.email})
                      </Typography>
                    </div>
                  )}
                  {selectedTicket.resolution && (
                    <div>
                      <Typography variant="small" className="text-gray-600">Resolution</Typography>
                      <Typography variant="small" className="text-gray-700 whitespace-pre-wrap">
                        {selectedTicket.resolution}
                      </Typography>
                    </div>
                  )}
                  {selectedTicket.resolvedBy && (
                    <div className="mt-3">
                      <Typography variant="small" className="text-gray-600">Resolved By</Typography>
                      <Typography variant="small" className="font-medium">
                        {selectedTicket.resolvedBy.userName} on {new Date(selectedTicket.resolvedAt).toLocaleString()}
                      </Typography>
                    </div>
                  )}
                </Card>
              )}

              {/* Internal Notes */}
              {selectedTicket.internalNotes && selectedTicket.internalNotes.length > 0 && (
                <Card className="p-4">
                  <Typography variant="h6" className="font-bold mb-3">
                    Internal Notes ({selectedTicket.internalNotes.length})
                  </Typography>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {selectedTicket.internalNotes.map((note, idx) => (
                      <div key={idx} className="border-l-4 border-blue-500 pl-4 py-2">
                        <Typography variant="small" className="text-gray-700 mb-1">
                          {note.note}
                        </Typography>
                        <Typography variant="small" className="text-gray-500">
                          By {note.addedBy?.userName || "Unknown"} on {new Date(note.addedAt).toLocaleString()}
                        </Typography>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </Drawer>

      {/* Update Ticket Dialog */}
      <Dialog open={updateDialogOpen} handler={() => setUpdateDialogOpen(false)} size="md">
        <DialogHeader>Update Ticket</DialogHeader>
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Status"
              value={updateForm.status}
              onChange={(val) => setUpdateForm({ ...updateForm, status: val })}
            >
              <Option value="Open">Open</Option>
              <Option value="In Progress">In Progress</Option>
              <Option value="Resolved">Resolved</Option>
            </Select>
            
            <Select
              label="Priority"
              value={updateForm.priority}
              onChange={(val) => setUpdateForm({ ...updateForm, priority: val })}
            >
              <Option value="Low">Low</Option>
              <Option value="Medium">Medium</Option>
              <Option value="High">High</Option>
              <Option value="Critical">Critical</Option>
            </Select>
          </div>
          
          {updateForm.status === "Resolved" && (
            <Textarea
              label="Resolution"
              value={updateForm.resolution}
              onChange={(e) => setUpdateForm({ ...updateForm, resolution: e.target.value })}
              rows={3}
            />
          )}
          
          <Textarea
            label="Internal Note (Optional)"
            value={updateForm.internalNote}
            onChange={(e) => setUpdateForm({ ...updateForm, internalNote: e.target.value })}
            rows={3}
          />
        </DialogBody>
        <DialogFooter>
          <Button variant="text" color="gray" onClick={() => setUpdateDialogOpen(false)}>
            Cancel
          </Button>
          <Button color="blue" onClick={updateTicket} loading={updateLoading}>
            Update Ticket
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Add Note Dialog */}
      <Dialog open={noteDialogOpen} handler={() => setNoteDialogOpen(false)} size="md">
        <DialogHeader>Add Internal Note</DialogHeader>
        <DialogBody>
          <Textarea
            label="Note"
            value={noteForm.note}
            onChange={(e) => setNoteForm({ note: e.target.value })}
            rows={4}
            required
          />
        </DialogBody>
        <DialogFooter>
          <Button variant="text" color="gray" onClick={() => setNoteDialogOpen(false)}>
            Cancel
          </Button>
          <Button color="blue" onClick={addInternalNote} loading={noteLoading}>
            Add Note
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
