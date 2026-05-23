import { NextResponse } from 'next/server';
import { createSupabaseServerClient, createSupabaseFromAccessToken } from '@/lib/supabase/server';
import { getAdminSupabaseClient } from '@/lib/supabase/admin';

function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

async function getAuthContext(request) {
  // Prefer Authorization Bearer (used by our client-side flows)
  const authHeader = request.headers.get('authorization') || '';
  let token = null;
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (token) {
    const supabase = createSupabaseFromAccessToken(token);
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return { supabase: null, user: null };
    return { supabase, user: data.user };
  }
  // Fallback to cookie-based session
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return { supabase: null, user: null };
  return { supabase, user: data.user };
}

async function requireAdmin(request) {
  const { supabase, user } = await getAuthContext(request);
  if (!user) return { error: json({ error: 'Unauthorized' }, 401) };
  // Use admin client to read role (avoids relying on RLS for the lookup)
  const admin = getAdminSupabaseClient();
  const { data: profile, error } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (error || !profile || profile.role !== 'admin') {
    return { error: json({ error: 'Forbidden' }, 403) };
  }
  return { user, supabase };
}

async function handler(request, { params }) {
  const segments = (params?.path || []);
  const path = '/' + segments.join('/');
  const method = request.method;

  try {
    // ---------- HEALTH ----------
    if (path === '/health' && method === 'GET') {
      return json({ ok: true });
    }

    // ---------- AUTH ----------
    if (path === '/auth/signup' && method === 'POST') {
      const body = await request.json();
      const { email, password, full_name } = body || {};
      if (!email || !password) return json({ error: 'Email and password required' }, 400);
      const admin = getAdminSupabaseClient();
      // Create user with admin (auto-confirms email so signup -> immediate login works)
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: full_name || '' },
      });
      if (error) return json({ error: error.message }, 400);
      // Sign in with password to return a session immediately
      const supabase = createSupabaseFromAccessToken(null);
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) return json({ error: signInError.message }, 400);
      return json({ session: signInData.session, user: signInData.user });
    }

    if (path === '/auth/login' && method === 'POST') {
      const body = await request.json();
      const { email, password } = body || {};
      if (!email || !password) return json({ error: 'Email and password required' }, 400);
      const supabase = createSupabaseFromAccessToken(null);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return json({ error: error.message }, 401);
      return json({ session: data.session, user: data.user });
    }

    if (path === '/auth/me' && method === 'GET') {
      const { user } = await getAuthContext(request);
      if (!user) return json({ error: 'Unauthorized' }, 401);
      const admin = getAdminSupabaseClient();
      const { data: profile } = await admin
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      return json({ user, profile });
    }

    // ---------- NOTES ----------
    if (path === '/notes' && method === 'GET') {
      const { supabase, user } = await getAuthContext(request);
      if (!user) return json({ error: 'Unauthorized' }, 401);
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) return json({ error: error.message }, 500);
      return json({ notes: data });
    }

    if (path === '/notes' && method === 'POST') {
      const { supabase, user } = await getAuthContext(request);
      if (!user) return json({ error: 'Unauthorized' }, 401);
      const body = await request.json();
      const title = String(body?.title || '').trim();
      const content = String(body?.content || '').trim();
      if (!title) return json({ error: 'Title is required' }, 400);
      const { data, error } = await supabase
        .from('notes')
        .insert({ title, content, user_id: user.id })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ note: data }, 201);
    }

    if (path.startsWith('/notes/') && segments.length === 2) {
      const id = segments[1];
      const { supabase, user } = await getAuthContext(request);
      if (!user) return json({ error: 'Unauthorized' }, 401);

      if (method === 'PATCH' || method === 'PUT') {
        const body = await request.json();
        const update = { updated_at: new Date().toISOString() };
        if (typeof body?.title === 'string') update.title = body.title.trim();
        if (typeof body?.content === 'string') update.content = body.content;
        const { data, error } = await supabase
          .from('notes')
          .update(update)
          .eq('id', id)
          .eq('user_id', user.id)
          .select()
          .single();
        if (error) return json({ error: error.message }, 500);
        return json({ note: data });
      }
      if (method === 'DELETE') {
        const { error } = await supabase
          .from('notes')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true });
      }
    }

    // ---------- ADMIN ----------
    if (path === '/admin/users' && method === 'GET') {
      const check = await requireAdmin(request);
      if (check.error) return check.error;
      const admin = getAdminSupabaseClient();
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      if (error) return json({ error: error.message }, 500);
      // Merge profile roles
      const ids = data.users.map((u) => u.id);
      const { data: profiles } = await admin.from('profiles').select('id, role, full_name').in('id', ids);
      const roleMap = new Map((profiles || []).map((p) => [p.id, p]));
      const users = data.users.map((u) => ({
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        role: roleMap.get(u.id)?.role || 'user',
        full_name: roleMap.get(u.id)?.full_name || '',
      }));
      return json({ users });
    }

    if (path.startsWith('/admin/users/') && segments.length >= 3) {
      // /admin/users/:id  or  /admin/users/:id/role
      const userId = segments[2];
      const sub = segments[3];

      if (!sub && method === 'DELETE') {
        const check = await requireAdmin(request);
        if (check.error) return check.error;
        if (check.user.id === userId) {
          return json({ error: 'You cannot delete your own account' }, 400);
        }
        const admin = getAdminSupabaseClient();
        const { error } = await admin.auth.admin.deleteUser(userId);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true });
      }

      if (sub === 'role' && method === 'PATCH') {
        const check = await requireAdmin(request);
        if (check.error) return check.error;
        const body = await request.json();
        const newRole = body?.role;
        if (!['user', 'admin'].includes(newRole)) {
          return json({ error: 'Invalid role' }, 400);
        }
        const admin = getAdminSupabaseClient();
        const { error } = await admin.from('profiles').update({ role: newRole }).eq('id', userId);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true });
      }
    }

    return json({ error: 'Not found', path, method }, 404);
  } catch (e) {
    console.error('API error', e);
    return json({ error: e.message || 'Internal error' }, 500);
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
