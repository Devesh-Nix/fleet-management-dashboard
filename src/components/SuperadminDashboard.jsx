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
  Menu,
  MenuHandler,
  MenuList,
  MenuItem
} from "@material-tailwind/react";
import { useState, useEffect } from "react";
import SuperadminSidebar from "./SuperadminSidebar";
import SuperadminSupportManagement from "./SuperadminSupportManagement";
import SuperadminFinanceManagement from "./SuperadminFinanceManagement";
import { API_BASE_URL } from "../services/api";

const initialAccountForm = {
  account_name: "",
  account_type: "Business",
  primary_contact_name: "",
  primary_contact_email: "",
  primary_contact_phone: "",
  subscription_plan: "Premium",
  company_size: "",
  industry: "",
  website: "",
  user_name: "",
  user_email: "",
  user_password: "",
  user_phone: "",
};

export default function SuperadminDashboard({ user, onLogout }) {
  const [activeSection, setActiveSection] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [accountForm, setAccountForm] = useState(initialAccountForm);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [addSuccess, setAddSuccess] = useState("");
  const [addGpsDialogOpen, setAddGpsDialogOpen] = useState(false);
  const [gpsForm, setGpsForm] = useState({ gps_provider: '', api_key: '', api_url: '' });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [gpsAccount, setGpsAccount] = useState(null);

  useEffect(() => {
    setLoading(true);
    const token = localStorage.getItem("superadminToken");
    fetch(`${API_BASE_URL}/accounts`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : undefined,
      },
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setAccounts(data.accounts);
        else setError("Failed to fetch accounts");
      })
      .catch(() => setError("Failed to fetch accounts"))
      .finally(() => setLoading(false));
  }, []);

  const filteredAccounts = accounts.filter(
    (a) =>
      a.account_name.toLowerCase().includes(search.toLowerCase()) ||
      a.primary_contact_email.toLowerCase().includes(search.toLowerCase())
  );

  const openFlyout = (account) => {
    setSelected(null);
    setFlyoutOpen(true);
    const token = localStorage.getItem("superadminToken");
    fetch(`${API_BASE_URL}/accounts/${account._id}`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : undefined,
      },
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.account) setSelected(data.account);
        else setSelected({ error: "Failed to fetch account details" });
      })
      .catch(() => setSelected({ error: "Failed to fetch account details" }));
  };
  const closeFlyout = () => {
    setFlyoutOpen(false);
    setSelected(null);
  };

  const handleAddAccount = () => {
    setAccountForm(initialAccountForm);
    setAddError("");
    setAddDrawerOpen(true);
  };

  const handleAccountFormChange = (e) => {
    setAccountForm({ ...accountForm, [e.target.name]: e.target.value });
  };

  const submitAddAccount = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError("");
    setAddSuccess("");
    const token = localStorage.getItem("superadminToken");
    try {
      // Build payload with flat user_* fields as expected by the backend
      const payload = {
        account_name: accountForm.account_name,
        account_type: accountForm.account_type,
        status: "Active",
        primary_contact_name: accountForm.primary_contact_name,
        primary_contact_email: accountForm.primary_contact_email,
        primary_contact_phone: accountForm.primary_contact_phone,
        subscription_plan: accountForm.subscription_plan,
        company_size: accountForm.company_size,
        industry: accountForm.industry,
        website: accountForm.website,
        user_name: accountForm.user_name,
        user_email: accountForm.user_email,
        user_password: accountForm.user_password,
        user_phone: accountForm.user_phone,
      };
      const res = await fetch(`${API_BASE_URL}/accounts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAddDrawerOpen(false);
        setAccountForm(initialAccountForm);
        setAddSuccess(`Account "${data.account.account_name}" created successfully! Admin login: ${data.owner?.email}`);
        // Refresh accounts list
        setLoading(true);
        fetch(`${API_BASE_URL}/accounts`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : undefined,
          },
          credentials: "include",
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.success) setAccounts(data.accounts);
            else setError("Failed to fetch accounts");
          })
          .catch(() => setError("Failed to fetch accounts"))
          .finally(() => setLoading(false));
        // Auto-dismiss success notification after 6 seconds
        setTimeout(() => setAddSuccess(""), 6000);
      } else {
        setAddError(data.message || "Failed to add account");
      }
    } catch (err) {
      setAddError("Failed to add account");
    } finally {
      setAddLoading(false);
    }
  };

  const handleOpenAddGpsDialog = () => {
    if (!selected || !selected._id) {
      setGpsError("Please select an account first.");
      return;
    }
    setGpsForm({ gps_provider: '', api_key: '', api_url: '' });
    setGpsError("");
    setGpsAccount(null); // Clear previous account
    setAddGpsDialogOpen(true);
  };
  const handleCloseAddGpsDialog = () => {
    setAddGpsDialogOpen(false);
    setGpsError("");
  };

  const handleOpenAddGpsDialogForAccount = (account) => {
    setGpsForm({ gps_provider: '', api_key: '', api_url: '' });
    setGpsError("");
    setGpsAccount(account);
    setAddGpsDialogOpen(true);
  };

  const handleAddGpsProvider = async (e) => {
    e.preventDefault();
    console.log("Submitting GPS Provider", gpsForm, gpsAccount?._id);
    setGpsLoading(true);
    setGpsError("");
    const token = localStorage.getItem("superadminToken");
    try {
      const res = await fetch(`${API_BASE_URL}/accounts/${gpsAccount._id}/register-vehicles`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        credentials: "include",
        body: JSON.stringify(gpsForm),
      });
      console.log(res);
      const data = await res.json();
      if (res.ok && data.success) {
        setAddGpsDialogOpen(false);
        setGpsForm({ gps_provider: '', api_key: '', api_url: '' });
        // Refresh account details if drawer is open for this account
        if (selected && selected._id === gpsAccount._id) {
          fetch(`${API_BASE_URL}/accounts/${gpsAccount._id}`, {
            headers: {
              Authorization: token ? `Bearer ${token}` : undefined,
            },
            credentials: "include",
          })
            .then((res) => res.json())
            .then((data) => {
              if (data.success && data.account) setSelected(data.account);
            });
        }
      } else {
        setGpsError(data.message || "Failed to add GPS provider");
      }
    } catch (err) {
      setGpsError("Failed to add GPS provider");
    } finally {
      setGpsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <SuperadminSidebar onLogout={onLogout} activeSection={activeSection} setActiveSection={setActiveSection} />
      <main className="flex-1 flex flex-col">
        <div className="flex items-center justify-between bg-white border-b border-gray-200 px-8 py-4">
          <div>
            <Typography variant="h4" className="font-bold mb-1">{activeSection}</Typography>
          </div>
          <div className="flex items-center gap-3">
            {/* Placeholder for user avatar/name */}
            <Typography variant="small" className="font-medium">{user?.name || "Superadmin"}</Typography>
          </div>
        </div>
        <div className="flex-1 p-6 overflow-auto">
          {activeSection === "Accounts" && (
            <>
              {addSuccess && (
                <div className="flex items-center gap-3 bg-green-50 border border-green-300 text-green-800 rounded-xl px-5 py-3 mb-4 shadow-sm">
                  <span className="text-green-600 text-lg">✓</span>
                  <span className="text-sm font-medium">{addSuccess}</span>
                  <button onClick={() => setAddSuccess("")} className="ml-auto text-green-600 hover:text-green-900 text-lg leading-none">×</button>
                </div>
              )}
              <div className="flex items-center gap-4 mb-4 flex-wrap">
                <Input
                  type="text"
                  placeholder="Search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm w-full max-w-md"
                  containerProps={{ className: "w-full max-w-md" }}
                />
                <Button
                  color="black"
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={handleAddAccount}
                >
                  Add account
                </Button>
              </div>
              <Card className="overflow-x-auto shadow-lg rounded-2xl">
                <table className="min-w-full bg-white rounded-2xl">
                  <thead className="sticky top-0 z-10 bg-white border-b border-gray-200">
                    <tr>
                      <th className="py-4 px-4 text-sm font-semibold text-gray-700 text-left">Account Name</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Status</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Primary Contact Name</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Primary Contact Email</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Company Size</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Industry</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Subscription Plan</th>
                      <th className="py-4 px-3 text-sm font-semibold text-gray-700 text-left">Created At</th>
                      <th className="py-4 px-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={9} className="text-center py-8 text-gray-400">Loading...</td></tr>
                    ) : error ? (
                      <tr><td colSpan={9} className="text-center py-8 text-red-400">{error}</td></tr>
                    ) : filteredAccounts.length === 0 ? (
                      <tr><td colSpan={9} className="text-center py-8 text-gray-400">No accounts found.</td></tr>
                    ) : (
                      filteredAccounts.map((a, idx) => (
                        <tr key={a._id} className={
                          `border-b border-gray-100 transition ${idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'} hover:bg-blue-50`}
                        >
                          <td className="py-4 px-4 font-medium text-gray-900 rounded-l-xl">
                            <button
                              className="text-blue-700 hover:underline hover:text-blue-900 transition font-semibold outline-none"
                              onClick={() => openFlyout(a)}
                            >
                              {a.account_name}
                            </button>
                          </td>
                          <td className="py-4 px-3">
                            <Chip value={a.status} color={a.status === "Active" ? "green" : "gray"} size="sm" className="text-xs px-2 py-0.5 font-bold" />
                          </td>
                          <td className="py-4 px-3">{a.primary_contact_name}</td>
                          <td className="py-4 px-3">{a.primary_contact_email}</td>
                          <td className="py-4 px-3">{a.company_size}</td>
                          <td className="py-4 px-3">{a.industry}</td>
                          <td className="py-4 px-3">{a.subscription_plan}</td>
                          <td className="py-4 px-3 text-sm text-gray-500">{new Date(a.created_at).toLocaleDateString()}</td>
                          <td className="py-4 px-3 text-right rounded-r-xl">
                            <Menu placement="left-start">
                              <MenuHandler>
                                <IconButton variant="text" size="sm" color="blue-gray">
                                  <span className="text-xl">⋮</span>
                                </IconButton>
                              </MenuHandler>
                              <MenuList>
                                <MenuItem onClick={() => handleOpenAddGpsDialogForAccount(a)}>
                                  Add GPS Provider
                                </MenuItem>
                                {/* Add more actions here if needed */}
                              </MenuList>
                            </Menu>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </Card>
            </>
          )}
          
          {activeSection === "Support Management" && (
            <SuperadminSupportManagement />
          )}
          
          {(activeSection === "Finance-Subscription Management" || activeSection === "Order Subscription") && (
            <SuperadminFinanceManagement />
          )}
        </div>
        {/* Drawer for account details */}
        <Drawer open={flyoutOpen} onClose={closeFlyout} placement="right" size={600} className="p-0">
          <div className="flex items-center justify-between bg-gray-100 px-6 py-4 border-b sticky top-0 z-10">
            <Typography variant="h5" className="font-bold">
              {selected?.account_name || selected?.error || "Account Details"}
            </Typography>
            <IconButton variant="text" color="blue-gray" onClick={closeFlyout} className="ml-2">
              <span className="text-2xl">×</span>
            </IconButton>
          </div>
          <div className="px-6 py-4 space-y-6 overflow-y-auto max-h-[calc(100vh-64px)]">
            {!selected ? (
              <div className="text-center py-8 text-gray-400">Loading...</div>
            ) : selected.error ? (
              <div className="text-center py-8 text-red-400">{selected.error}</div>
            ) : (
              <>
                {/* Account Details */}
                <div className="space-y-2">
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Account Type:</Typography>
                    <Typography variant="small" className="font-medium">{selected.account_type}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Status:</Typography>
                    <Chip value={selected.status} color={selected.status === "Active" ? "green" : "gray"} size="sm" className="text-xs px-2 py-0.5 font-bold" />
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Primary Contact Name:</Typography>
                    <Typography variant="small" className="font-medium">{selected.primary_contact_name}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Primary Contact Email:</Typography>
                    <Typography variant="small" className="font-medium">{selected.primary_contact_email}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Primary Contact Phone:</Typography>
                    <Typography variant="small" className="font-medium">{selected.primary_contact_phone}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Company Size:</Typography>
                    <Typography variant="small" className="font-medium">{selected.company_size}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Industry:</Typography>
                    <Typography variant="small" className="font-medium">{selected.industry}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Website:</Typography>
                    <a href={selected.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-medium">{selected.website}</a>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Subscription Plan:</Typography>
                    <Typography variant="small" className="font-medium">{selected.subscription_plan}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Created At:</Typography>
                    <Typography variant="small" className="font-medium">{new Date(selected.created_at).toLocaleString()}</Typography>
                  </div>
                  <div className="flex gap-4">
                    <Typography variant="small" className="text-gray-600 w-40">Updated At:</Typography>
                    <Typography variant="small" className="font-medium">{new Date(selected.updated_at).toLocaleString()}</Typography>
                  </div>
                </div>
                {/* Vehicles Section */}
                <div>
                  <Typography variant="h6" className="font-bold mb-2">Vehicles ({selected.vehicles?.length || 0})</Typography>
                  {selected.vehicles && selected.vehicles.length > 0 ? (
                    <div className="overflow-x-auto rounded-lg border border-gray-100">
                      <table className="min-w-full text-xs">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-3 py-2 text-left font-semibold text-gray-700">Number</th>
                            <th className="px-3 py-2 text-left font-semibold text-gray-700">Type</th>
                            <th className="px-3 py-2 text-left font-semibold text-gray-700">Status</th>
                            <th className="px-3 py-2 text-left font-semibold text-gray-700">GPS Provider</th>
                            <th className="px-3 py-2 text-left font-semibold text-gray-700">Reg. Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selected.vehicles.map(v => (
                            <tr key={v._id} className="border-b last:border-b-0">
                              <td className="px-3 py-2 font-medium">{v.vehicleNumber}</td>
                              <td className="px-3 py-2">{v.type}</td>
                              <td className="px-3 py-2">
                                <Chip value={v.status} color={v.status === "Active" ? "green" : "gray"} size="sm" className="text-xs px-2 py-0.5 font-bold" />
                              </td>
                              <td className="px-3 py-2">{v.gpsProvider}</td>
                              <td className="px-3 py-2">{v.registrationDate ? new Date(v.registrationDate).toLocaleDateString() : "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Typography variant="small" className="text-gray-500">No vehicles found.</Typography>
                  )}
                </div>
                {/* GPS Providers Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Typography variant="h6" className="font-bold">
                      GPS Providers ({Array.isArray(selected.gps_providers) ? selected.gps_providers.length : 0})
                    </Typography>
                    {/* Removed Add GPS Provider button from flyout */}
                  </div>
                  <div className="space-y-3 overflow-y-auto pr-2">
                    {Array.isArray(selected.gps_providers) && selected.gps_providers.length > 0 ? (
                      selected.gps_providers.map((gps, idx) => (
                        <Card
                          key={idx}
                          className="p-4 flex flex-col gap-1 bg-gray-50 border-2 border-blue-400 shadow-none"
                        >
                          <Typography variant="small" className="font-bold text-gray-800">
                            {idx + 1}. {gps.provider}
                          </Typography>
                          <Typography variant="small" className="text-gray-600">
                            API URL: <a href={gps.api_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-medium break-all">{gps.api_url}</a>
                          </Typography>
                        </Card>
                      ))
                    ) : (
                      <Typography variant="small" className="text-gray-500">No GPS providers found.</Typography>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
          {/* <div className="px-6 py-3 bg-gray-50 border-t sticky bottom-0 z-10">
            <Button color="blue-gray" variant="outlined" onClick={closeFlyout} fullWidth>Close</Button>
          </div> */}
        </Drawer>
        {/* Add Account Drawer */}
        <Drawer open={addDrawerOpen} onClose={() => setAddDrawerOpen(false)} placement="right" size={500} className="p-0">
          <div className="flex items-center justify-between bg-gray-100 px-6 py-4 border-b sticky top-0 z-10">
            <Typography variant="h5" className="font-bold">Add Account</Typography>
            <IconButton variant="text" color="blue-gray" onClick={() => setAddDrawerOpen(false)} className="ml-2">
              <span className="text-2xl">×</span>
            </IconButton>
          </div>
          <form onSubmit={submitAddAccount} className="px-6 py-4 space-y-4 overflow-y-auto max-h-[calc(100vh-64px)]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Account Name" name="account_name" value={accountForm.account_name} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Account Type" name="account_type" value={accountForm.account_type} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Primary Contact Name" name="primary_contact_name" value={accountForm.primary_contact_name} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Primary Contact Email" name="primary_contact_email" value={accountForm.primary_contact_email} onChange={handleAccountFormChange} required type="email" size="lg" />
              <Input label="Primary Contact Phone" name="primary_contact_phone" value={accountForm.primary_contact_phone} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Subscription Plan" name="subscription_plan" value={accountForm.subscription_plan} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Company Size" name="company_size" value={accountForm.company_size} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Industry" name="industry" value={accountForm.industry} onChange={handleAccountFormChange} required size="lg" />
              <Input label="Website" name="website" value={accountForm.website} onChange={handleAccountFormChange} required type="url" size="lg" />
              <Input label="User Name" name="user_name" value={accountForm.user_name} onChange={handleAccountFormChange} required size="lg" />
              <Input label="User Email" name="user_email" value={accountForm.user_email} onChange={handleAccountFormChange} required type="email" size="lg" />
              <Input label="User Password" name="user_password" value={accountForm.user_password} onChange={handleAccountFormChange} required type="password" size="lg" />
              <Input label="User Phone" name="user_phone" value={accountForm.user_phone} onChange={handleAccountFormChange} required size="lg" />
            </div>
            {addError && <Typography color="red" className="text-center text-xs font-medium">{addError}</Typography>}
            <Button type="submit" color="blue" fullWidth size="lg" className="mt-2 shadow-md font-bold text-base py-3" disabled={addLoading}>
              {addLoading ? "Adding..." : "Add Account"}
            </Button>
          </form>
        </Drawer>
        {/* Only render dialog if addGpsDialogOpen and gpsAccount are set */}
        {addGpsDialogOpen && gpsAccount && (
          <Dialog open={addGpsDialogOpen} handler={handleCloseAddGpsDialog} size="sm">
            <DialogHeader>Add GPS Provider</DialogHeader>
            <DialogBody>
              <form className="space-y-4" id="add-gps-form" onSubmit={handleAddGpsProvider}>
                <Input label="Provider Name" name="gps_provider" value={gpsForm.gps_provider} onChange={e => setGpsForm({ ...gpsForm, gps_provider: e.target.value })} required size="lg" />
                <Input label="API Key" name="api_key" value={gpsForm.api_key} onChange={e => setGpsForm({ ...gpsForm, api_key: e.target.value })} required size="lg" />
                <Input label="API URL" name="api_url" value={gpsForm.api_url} onChange={e => setGpsForm({ ...gpsForm, api_url: e.target.value })} required size="lg" />
                {gpsError && <Typography color="red" className="text-xs font-medium">{gpsError}</Typography>}
                <div className="flex justify-end gap-2 mt-4">
                  <Button variant="text" color="gray" onClick={handleCloseAddGpsDialog}>Cancel</Button>
                  <Button color="blue" type="submit" disabled={gpsLoading}>
                    {gpsLoading ? "Adding..." : "Add"}
                  </Button>
                </div>
              </form>
            </DialogBody>
          </Dialog>
        )}
      </main>
    </div>
  );
}
