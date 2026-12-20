import React, { useMemo, useState } from 'react';
import { INDIAN_FOOD_DB } from '../data/fitmindData';
import { FitmindState } from '../store/useFitmindStore';
import { IndianFoodItem, LoggedMeal } from '../types';

interface NutritionViewProps {
  state: FitmindState;
  onLogMeal: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
  onRemoveMeal: (mealId: string) => void;
}

export const NutritionView: React.FC<NutritionViewProps> = ({
  state,
  onLogMeal,
  onRemoveMeal,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | IndianFoodItem['category']>('All');

  const totalProtein = state.loggedMeals.reduce((acc, m) => acc + m.proteinG, 0);
  const totalCalories = state.loggedMeals.reduce((acc, m) => acc + m.calories, 0);
  const proteinPct = Math.min(
    100,
    Math.round((totalProtein / Math.max(1, state.settings.dailyProteinGoalG)) * 100)
  );

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDIAN_FOOD_DB.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      const matchesQuery = !q || item.name.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [query, category]);

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Daily Protein & Calorie Summary */}
      <article className="p-gutter-lg rounded-lg bg-surface-container-low border border-primary flex flex-col gap-gutter-md">
        <header className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                restaurant
              </span>
            </span>
            <div>
              <h2 className="font-headline text-title-md text-on-surface">Indian Food &amp; Protein</h2>
              <span className="text-label-sm text-on-surface-variant">
                Verified local database · Affordable daily staples
              </span>
            </div>
          </div>
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-highest text-primary text-label-sm">
            Local
          </span>
        </header>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col">
            <span className="text-label-sm text-on-surface-variant">Protein Today</span>
            <span className="font-mono text-mono-lg text-primary tabular-nums">
              {totalProtein} / {state.settings.dailyProteinGoalG}g
            </span>
          </div>
          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col">
            <span className="text-label-sm text-on-surface-variant">Food Intake</span>
            <span className="font-mono text-mono-lg text-on-surface tabular-nums">
              {totalCalories} kcal
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between text-label-sm">
            <span className="text-on-surface-variant">Daily Protein Target</span>
            <span className="font-mono text-primary tabular-nums">{proteinPct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-container-highest overflow-hidden">
            <div
              style={{ width: `${proteinPct}%` }}
              className="h-full rounded-full bg-primary transition-all duration-surface-enter"
            />
          </div>
        </div>
      </article>

      {/* Search & Category Filter */}
      <section className="flex flex-col gap-gutter-md">
        <div className="relative">
          <span
            className="material-symbols-outlined text-title-md text-outline absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search paneer, soya chunks, moong dal chilla, eggs..."
            className="w-full rounded-full bg-surface-container-low border border-outline-variant pl-10 pr-gutter-lg py-gutter-sm text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs no-scrollbar">
          {(['All', 'Vegetarian', 'Eggetarian', 'Non-Veg', 'Staple'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 min-h-[34px] px-gutter-md rounded-full text-label-sm ${
                category === cat
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low border border-outline-variant text-on-surface-variant'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Verified Indian Food List */}
        <div className="flex flex-col gap-gutter-sm">
          {filteredFoods.map((food) => (
            <article
              key={food.id}
              className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <span className="text-label-lg text-on-surface">{food.name}</span>
                  <span className="px-gutter-xs py-[1px] rounded-sm bg-primary-container text-on-primary-container text-[11px]">
                    Verified
                  </span>
                </div>
                <span className="text-label-sm text-on-surface-variant">
                  {food.serving} · {food.category} · {food.calories} kcal · C {food.carbsG}g / F {food.fatsG}g
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {food.proteinG}g P
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onLogMeal({
                      foodId: food.id,
                      name: food.name,
                      serving: food.serving,
                      servingsCount: 1,
                      proteinG: food.proteinG,
                      calories: food.calories,
                    })
                  }
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary transition-colors duration-state-change"
                  aria-label={`Log ${food.name}`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Today's Meal Log */}
      <section className="flex flex-col gap-gutter-sm">
        <h3 className="font-headline text-headline-md text-on-surface">Today&apos;s Meal Log</h3>
        {state.loggedMeals.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">
            No meals logged yet. Tap + on any verified Indian food above to track protein and calories.
          </p>
        ) : (
          state.loggedMeals.map((meal) => (
            <div
              key={meal.id}
              className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-sm"
            >
              <div>
                <p className="text-label-lg text-on-surface">{meal.name}</p>
                <span className="text-label-sm text-on-surface-variant">
                  {meal.serving} · {meal.loggedAt}
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {meal.proteinG}g · {meal.calories} kcal
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveMeal(meal.id)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container text-on-surface-variant hover:text-error"
                  aria-label={`Remove ${meal.name}`}
                >
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
