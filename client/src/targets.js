// Daily target calculation (MVP-4). Shared so the Home and Nutrition pages use the same numbers.
export function calculateTargets(profile) {
  const { age, height_in, weight_lb, sex, goal } = profile;
  const weightKg = weight_lb / 2.205;
  const heightCm = height_in * 2.54;

  const bmr =
    sex === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  let calories = bmr * 1.55;
  if (goal === "lose") calories -= 500;
  if (goal === "gain") calories += 300;
  calories = Math.round(calories);

  const protein = Math.round(weight_lb * 0.8);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);

  return { calories, protein, fat, carbs };
}