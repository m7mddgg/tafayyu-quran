'use client';

import { useState } from 'react';
import Link from 'next/link';
import { readPagesFrom } from '../../lib/reading';
import { restore, snapshot, validateBackup } from '../../lib/progress';

export default function BackupPage() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const button = 'rounded-xl border border-emerald-700 px-4 py-3 font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer';

  async function run(action: () => Promise<void> | void) {
    setBusy(true);
    setMessage('');
    try {
      readPagesFrom(localStorage);
      await action();
    } catch {
      setMessage('تعذرت العملية. تأكد من صحة النسخة وتوفر مساحة التخزين، ومن الاتصال عند استخدام الحساب.');
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const data = JSON.stringify(snapshot(localStorage));
    const file = new Blob([data], {type: 'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'tafayyu-' + new Date().toISOString().slice(0,10) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function importProgress(value: unknown) {
    const backup = validateBackup(value);
    const date = new Date(backup.savedAt).toLocaleString('ar');
    if (!confirm('استبدال التقدم الحالي بنسخة ' + date + '؟')) return;
    restore(localStorage, backup);
    setMessage('تمت الاستعادة. أعد فتح التطبيق لعرض التقدم المحدّث.');
  }

  async function cloud(save: boolean) {
    const {getAuth, signInWithPopup, inMemoryPersistence, setPersistence, GoogleAuthProvider, signOut} = await import('firebase/auth');
    const {doc, getDocFromServer, setDoc} = await import('firebase/firestore');
    const {default:app, db} = await import('../../lib/firebase');
    const auth = getAuth(app);
    await setPersistence(auth, inMemoryPersistence);
    const {user} = await signInWithPopup(auth, new GoogleAuthProvider());
    try {
      const ref = doc(db, 'readingProgress', user.uid);
      if (save) {
        if (!confirm('حفظ التقدم في حساب ' + user.email + ' واستبدال النسخة السابقة؟')) return;
        await setDoc(ref, snapshot(localStorage));
        setMessage('تم حفظ التقدم في حسابك.');
      } else {
        const saved = await getDocFromServer(ref);
        if (saved.exists()) importProgress(saved.data());
        else setMessage('لا توجد نسخة لهذا الحساب.');
      }
    } finally {
      await signOut(auth);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-emerald-50 px-4 py-12 text-gray-800">
      <section className="mx-auto max-w-xl space-y-6 rounded-3xl bg-white p-7 shadow-md">
        <Link href="/" className="font-bold text-emerald-800">العودة للرئيسية</Link>
        <h1 className="text-3xl font-bold text-emerald-800">نسخة احتياطية للتقدّم</h1>
        <p className="leading-8">احفظ خطط الختمة والحفظ والصفحات المنجزة وسجل القراءة وآخر علامة. لنقل التقدّم، افتح هذه الصفحة على الجهاز الآخر واسترجع الملف.</p>
        <fieldset disabled={busy} className="flex flex-wrap gap-3 disabled:opacity-60">
          <button className={button} onClick={() => run(download)}>حفظ ملف</button>
          <label className={button}>استرجاع ملف
            <input className="sr-only" type="file" accept=".json" onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void run(async () => {
                if (file.size > 1000000) throw new Error('File too large');
                importProgress(JSON.parse(await file.text()));
              });
            }}/>
          </label>
          <button className={button} onClick={() => run(() => {
            const last = localStorage.getItem('tafayyu_before_restore');
            if (last) importProgress(JSON.parse(last));
            else setMessage('لا توجد عملية استعادة سابقة.');
          })}>تراجع عن الاستعادة</button>
        </fieldset>
        {process.env.NEXT_PUBLIC_ENABLE_PROGRESS_SYNC === 'true' && (
          <fieldset disabled={busy} className="flex flex-wrap gap-3">
            <legend className="mb-3">للمزامنة اليدوية، احفظ التقدم ثم استرجعه بنفس حساب Google على جهازك الآخر.</legend>
            <button className={button} onClick={() => run(() => cloud(true))}>حفظ في الحساب</button>
            <button className={button} onClick={() => run(() => cloud(false))}>استرجاع من الحساب</button>
          </fieldset>
        )}
        <p role="status">{message}</p>
      </section>
    </main>
  );
}
