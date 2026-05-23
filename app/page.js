'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Notebook, ShieldCheck, LogOut, Plus, Pencil, Trash2, Users, FileText, Sparkles, Lock, Loader2, Shield } from 'lucide-react';

function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error || `Request failed (${r.status})`);
    return data;
  });
}

// ---------- Landing / Auth ----------
function LandingAuth({ onAuth }) {
  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const path = tab === 'login' ? '/auth/login' : '/auth/signup';
      const body = tab === 'login' ? { email, password } : { email, password, full_name: fullName };
      const data = await api(path, { method: 'POST', body });
      if (!data?.session?.access_token) throw new Error('No session returned');
      localStorage.setItem('sb_access_token', data.session.access_token);
      localStorage.setItem('sb_refresh_token', data.session.refresh_token || '');
      toast.success(tab === 'login' ? 'Welcome back!' : 'Account created!');
      onAuth(data.session.access_token);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      <div className="container mx-auto px-4 py-12 lg:py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
          {/* Hero */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 text-indigo-700 px-3 py-1 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Supabase
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold tracking-tight text-slate-900">
              Your notes,
              <br />
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                private & secure.
              </span>
            </h1>
            <p className="text-lg text-slate-600 max-w-md">
              NoteKeeper is a clean SaaS dashboard for capturing your thoughts.
              Every note is private to you, protected by row-level security.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <Lock className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Per-user privacy</div>
                  <div className="text-sm text-slate-500">RLS-protected data</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Admin controls</div>
                  <div className="text-sm text-slate-500">Manage all users</div>
                </div>
              </div>
            </div>
          </div>

          {/* Auth card */}
          <Card className="shadow-2xl border-slate-200">
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Notebook className="h-6 w-6 text-indigo-600" />
                <span className="text-xl font-bold">NoteKeeper</span>
              </div>
              <CardTitle>Welcome</CardTitle>
              <CardDescription>Sign in or create your free account.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="grid grid-cols-2 w-full">
                  <TabsTrigger value="login">Log in</TabsTrigger>
                  <TabsTrigger value="signup">Sign up</TabsTrigger>
                </TabsList>
                <form onSubmit={submit} className="space-y-4 mt-6">
                  {tab === 'signup' && (
                    <div className="space-y-2">
                      <Label htmlFor="name">Full name</Label>
                      <Input
                        id="name"
                        placeholder="Jane Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {tab === 'login' ? 'Log in' : 'Create account'}
                  </Button>
                </form>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ---------- Notes Dashboard ----------
function NotesDashboard({ token }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api('/notes', { token });
      setNotes(data.notes || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setEditing(null); setTitle(''); setContent(''); setOpen(true); };
  const openEdit = (n) => { setEditing(n); setTitle(n.title); setContent(n.content || ''); setOpen(true); };

  const save = async () => {
    if (!title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await api(`/notes/${editing.id}`, { method: 'PATCH', body: { title, content }, token });
        toast.success('Note updated');
      } else {
        await api('/notes', { method: 'POST', body: { title, content }, token });
        toast.success('Note created');
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    try {
      await api(`/notes/${id}`, { method: 'DELETE', token });
      toast.success('Note deleted');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Your notes</h2>
          <p className="text-sm text-muted-foreground">Only you can see these.</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-2" /> New note
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : notes.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold">No notes yet</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">Create your first note to get started.</p>
            <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Create note</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.map((n) => (
            <Card key={n.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-base line-clamp-1">{n.title}</CardTitle>
                <CardDescription className="text-xs">
                  {new Date(n.updated_at || n.created_at).toLocaleString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-700 whitespace-pre-wrap line-clamp-5">{n.content || <span className="text-muted-foreground italic">No content</span>}</p>
              </CardContent>
              <CardFooter className="gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="sm" variant="outline" onClick={() => openEdit(n)}>
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700">
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this note?</AlertDialogTitle>
                      <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove(n.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit note' : 'New note'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Update your note.' : 'Write something down. Only you will see this.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My note" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea id="content" rows={6} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write here..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Create note'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- Admin Panel ----------
function AdminPanel({ token, currentUserId }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api('/admin/users', { token });
      setUsers(data.users || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const deleteUser = async (id) => {
    try {
      await api(`/admin/users/${id}`, { method: 'DELETE', token });
      toast.success('User deleted');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const toggleRole = async (id, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      await api(`/admin/users/${id}/role`, { method: 'PATCH', body: { role: newRole }, token });
      toast.success(`Role set to ${newRole}`);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Shield className="h-5 w-5 text-purple-600" />
            Admin · Users
          </h2>
          <p className="text-sm text-muted-foreground">All registered users. Be careful with deletions.</p>
        </div>
        <Badge variant="secondary">{users.length} users</Badge>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              <div className="grid grid-cols-12 px-4 py-3 text-xs font-medium text-muted-foreground uppercase">
                <div className="col-span-5">User</div>
                <div className="col-span-2">Role</div>
                <div className="col-span-3">Joined</div>
                <div className="col-span-2 text-right">Actions</div>
              </div>
              {users.map((u) => (
                <div key={u.id} className="grid grid-cols-12 px-4 py-3 items-center hover:bg-muted/40">
                  <div className="col-span-5 flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-indigo-100 text-indigo-700 text-xs">
                        {(u.email || '?').slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium text-sm">{u.email}</div>
                      <div className="text-xs text-muted-foreground">{u.full_name || '—'}</div>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className={u.role === 'admin' ? 'bg-purple-600' : ''}>
                      {u.role}
                    </Badge>
                  </div>
                  <div className="col-span-3 text-sm text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </div>
                  <div className="col-span-2 flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => toggleRole(u.id, u.role)} disabled={u.id === currentUserId}>
                      {u.role === 'admin' ? 'Demote' : 'Promote'}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" disabled={u.id === currentUserId}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this user?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This permanently deletes {u.email} and all their notes.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteUser(u.id)} className="bg-red-600 hover:bg-red-700">
                            Delete user
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ---------- Shell ----------
function AppShell({ token, me, onLogout }) {
  const [view, setView] = useState('notes');
  const isAdmin = me?.profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Notebook className="h-6 w-6 text-indigo-600" />
            <span className="font-bold text-lg">NoteKeeper</span>
          </div>
          <nav className="flex items-center gap-1">
            <Button variant={view === 'notes' ? 'default' : 'ghost'} size="sm" onClick={() => setView('notes')}>
              <FileText className="h-4 w-4 mr-2" /> Notes
            </Button>
            {isAdmin && (
              <Button variant={view === 'admin' ? 'default' : 'ghost'} size="sm" onClick={() => setView('admin')}>
                <Users className="h-4 w-4 mr-2" /> Admin
              </Button>
            )}
          </nav>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-indigo-100 text-indigo-700 text-xs">
                  {(me?.user?.email || '?').slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block">
                <div className="text-sm font-medium leading-tight">{me?.user?.email}</div>
                <div className="text-xs text-muted-foreground capitalize">{me?.profile?.role || 'user'}</div>
              </div>
            </div>
            <Separator orientation="vertical" className="h-6" />
            <Button variant="ghost" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4 mr-2" /> Log out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {view === 'notes' && <NotesDashboard token={token} />}
        {view === 'admin' && isAdmin && <AdminPanel token={token} currentUserId={me?.user?.id} />}
      </main>
    </div>
  );
}

// ---------- Root ----------
function App() {
  const [token, setToken] = useState(null);
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(true);

  const loadMe = useCallback(async (t) => {
    try {
      const data = await api('/auth/me', { token: t });
      setMe(data);
    } catch (e) {
      localStorage.removeItem('sb_access_token');
      setToken(null);
      setMe(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    const t = typeof window !== 'undefined' ? localStorage.getItem('sb_access_token') : null;
    if (t) {
      setToken(t);
      loadMe(t);
    } else {
      setChecking(false);
    }
  }, [loadMe]);

  const handleAuth = (t) => {
    setToken(t);
    loadMe(t);
  };

  const logout = () => {
    localStorage.removeItem('sb_access_token');
    localStorage.removeItem('sb_refresh_token');
    setToken(null);
    setMe(null);
    toast.success('Logged out');
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!token || !me) {
    return <LandingAuth onAuth={handleAuth} />;
  }

  return <AppShell token={token} me={me} onLogout={logout} />;
}

export default App;
