import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/fraunces/500.css';
import { Access } from '@/features/nutrition/ui/Access';
import { Diary } from '@/features/nutrition/ui/Diary';
import '@/features/nutrition/styles/index.scss';

export const metadata = {
  title: 'Nutrition | Item DC',
  description: 'Your private food diary, energy balance and nutrition trends.',
  robots: { index: false, follow: false },
};

export default function NutritionPage() {
  return <Access><div className="nutrition"><Diary /></div></Access>;
}
