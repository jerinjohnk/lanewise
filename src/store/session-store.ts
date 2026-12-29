// State that lives only while the app runs. A second store, not a slice of the app
// store: `persist` writes on every change, and this changes far more often than
// anything the user chose.
import { create } from 'zustand';

type Notice = { id: number; tone: 'success' | 'info' | 'danger'; title: string; body?: string };

type SessionState = {
  notices: {
    list: Notice[];
    actions: { posted: (notice: Omit<Notice, 'id'>) => void; dismissed: (id: number) => void };
  };
};

const MAX_NOTICES = 3;
let noticeSeq = 0;

const useSessionStore = create<SessionState>()((set) => ({
  notices: {
    list: [],
    actions: {
      posted: (notice) => {
        noticeSeq += 1;
        const id = noticeSeq;
        set((s) => ({
          notices: {
            ...s.notices,
            list: [...s.notices.list, { ...notice, id }].slice(-MAX_NOTICES),
          },
        }));
      },
      dismissed: (id) => {
        set((s) =>
          s.notices.list.some((n) => n.id === id)
            ? { notices: { ...s.notices, list: s.notices.list.filter((n) => n.id !== id) } }
            : s,
        );
      },
    },
  },
}));

const postNotice = (notice: Omit<Notice, 'id'>) => {
  useSessionStore.getState().notices.actions.posted(notice);
};

export { postNotice, useSessionStore };
export type { Notice };
