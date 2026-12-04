import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Send, MessageSquare, Globe, Shield } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import type { SupportedLanguage } from '../../types';

export function NotificationsPage({ portal }: { portal: 'worker' | 'client' | 'admin' }) {
  const queryClient = useQueryClient();
  const { data: notifications = [], isLoading } = useQuery<any[]>({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const markRead = async (id: number) => {
    await api.patch(`/notifications/${id}/read`);
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <DashboardLayout portal={portal} title="Notifications" subtitle="Real-time updates on bids, milestones, badges, and messages.">
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7D7B9] bg-white px-3.5 py-2 text-xs font-bold text-[#17211C] hover:bg-[#F9F5EB] cursor-pointer"
        >
          <CheckCheck className="h-4 w-4 text-[#047857]" /> Mark All Read
        </button>
      </div>

      {isLoading ? (
        <p className="text-sm text-[#4A5A52]">Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">No notifications yet.</div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`bharat-card flex items-start justify-between gap-4 p-4 ${
                n.isRead ? 'opacity-75' : 'border-l-4 border-l-[#EA580C]'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 text-[#EA580C]" />
                <div>
                  <p className="text-sm font-bold text-[#17211C]">{n.title}</p>
                  <p className="mt-0.5 text-xs text-[#4A5A52]">{n.message}</p>
                  <p className="mt-1 text-[11px] text-[#4A5A52]">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="shrink-0 rounded-lg bg-[#F9F5EB] px-2.5 py-1 text-[11px] font-bold text-[#047857] cursor-pointer"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function MessagesPage({ portal }: { portal: 'worker' | 'client' | 'admin' }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);
  const [messageText, setMessageText] = useState('');

  const { data: conversations = [] } = useQuery<any[]>({
    queryKey: ['conversations'],
    queryFn: async () => (await api.get('/conversations')).data.data,
  });

  useEffect(() => {
    if (!selectedConvId && conversations.length > 0) {
      setSelectedConvId(conversations[0].id);
    }
  }, [conversations, selectedConvId]);

  const { data: messages = [] } = useQuery<any[]>({
    queryKey: ['conversation-messages', selectedConvId],
    enabled: Boolean(selectedConvId),
    queryFn: async () => (await api.get(`/conversations/${selectedConvId}/messages`)).data.data,
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId || !messageText.trim()) return;
    await api.post(`/conversations/${selectedConvId}/messages`, { content: messageText.trim() });
    setMessageText('');
    queryClient.invalidateQueries({ queryKey: ['conversation-messages', selectedConvId] });
  };

  return (
    <DashboardLayout portal={portal} title="Private Messages" subtitle="Encrypted transport and participant-only client-worker messaging.">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="bharat-card p-3 lg:col-span-4">
          <p className="mb-2 px-2 text-xs font-bold uppercase text-[#4A5A52]">Conversations</p>
          {conversations.length === 0 ? (
            <p className="p-3 text-xs text-[#4A5A52]">No conversations yet.</p>
          ) : (
            <div className="space-y-1">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedConvId(c.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold cursor-pointer ${
                    selectedConvId === c.id ? 'bg-[#EA580C] text-white' : 'hover:bg-[#F9F5EB]'
                  }`}
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{c.peer?.name || 'Participant'}</p>
                    <p className="text-[10px] opacity-80 capitalize">{c.peer?.role}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bharat-card flex h-[440px] flex-col p-4 lg:col-span-8">
          <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
            {messages.map((m) => {
              const mine = m.senderId === user?.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-xs ${
                      mine ? 'bg-[#047857] text-white' : 'bg-[#F9F5EB] text-[#17211C]'
                    }`}
                  >
                    <p>{m.content}</p>
                    <p className="mt-1 text-[10px] opacity-70">
                      {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSend} className="mt-3 flex gap-2 border-t border-[#F3ECE0] pt-3">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Write a message..."
              disabled={!selectedConvId}
              className="flex-1 rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!selectedConvId || !messageText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" /> Send
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function SettingsPage({ portal }: { portal: 'worker' | 'client' | 'admin' }) {
  const { user, changeLanguage, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [lang, setLang] = useState<SupportedLanguage>(user?.preferredLanguage || 'en');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await api.patch('/users/me', { name, phone, preferredLanguage: lang });
      await changeLanguage(lang);
      await refreshProfile();
      setMsg('Account settings saved.');
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  };

  return (
    <DashboardLayout portal={portal} title="Account Settings" subtitle="Manage your language preference, contact details, and security.">
      <div className="bharat-card max-w-xl p-6">
        {msg && <p className="mb-3 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{msg}</p>}
        {err && <p className="mb-3 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{err}</p>}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold">
              <Globe className="h-3.5 w-3.5 text-[#EA580C]" /> Preferred Interface Language
            </label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as SupportedLanguage)}
              className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="bn">বাংলা (Bengali)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
          <div className="rounded-xl bg-[#F9F5EB] p-3 text-xs text-[#4A5A52]">
            <Shield className="mr-1.5 inline h-4 w-4 text-[#047857]" />
            Role: <span className="font-bold capitalize text-[#17211C]">{user?.role}</span> · Email Verified:{' '}
            <span className="font-bold">{user?.isEmailVerified ? 'Yes' : 'Pending'}</span>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] cursor-pointer"
          >
            Save Settings
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
