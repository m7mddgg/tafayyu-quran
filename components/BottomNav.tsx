"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { name: 'الرئيسية', path: '/', icon: '🏠' },
    { name: 'المصحف', path: '/quran', icon: '📖' },
    { name: 'الأذكار', path: '/adhkar', icon: '📿' },
    { name: 'المزيد', path: '/more', icon: '⚙️' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 pb-safe sm:hidden">
      <div className="flex justify-around items-center h-16 px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
          
          return (
            <Link 
              key={item.path} 
              href={item.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
                isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              <span className={`text-xl transition-transform duration-200 ${isActive ? 'scale-110 drop-shadow-sm' : 'scale-100 grayscale opacity-70'}`}>
                {item.icon}
              </span>
              <span className={`text-[10px] font-bold ${isActive ? 'opacity-100' : 'opacity-70 font-normal'}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
