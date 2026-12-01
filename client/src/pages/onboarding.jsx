import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../AuthContext";
import "../onboarding.css";

function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [goal, setGoal] = useState("maintain");
  const [age, setAge] = useState("");
  const [heightFt, setHeightFt] = useState("");
  const [heightIn, setHeightIn] = useState("");
  const [weight, setWeight] = useState("");
  const [sex, setSex] = useState("male");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const ageNum = Number(age);
    const weightNum = Number(weight);
    const totalHeightIn = Number(heightFt) * 12 + Number(heightIn || 0);

    if (ageNum < 14 || ageNum > 100) {
      setError("Age must be between 14 and 100.");
      return;
    }
    if (totalHeightIn < 48 || totalHeightIn > 90) {
      setError("Height must be between 4'0\" and 7'6\".");
      return;
    }
    if (weightNum < 70 || weightNum > 650) {
      setError("Weight must be between 70 and 650 lb.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      goal,
      age: ageNum,
      height_in: totalHeightIn,
      weight_lb: weightNum,
      sex,
    });
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }
    navigate("/dashboard");
  }

  return (
    <div className="onboarding-card">
      <h1 className="onboarding-title">Tell us about you</h1>
      <p className="onboarding-subtitle">
        This sets up your daily calorie and macro targets.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="ob-field">
          <label htmlFor="goal">Goal</label>
          <select
            id="goal"
            className="ob-input"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          >
            <option value="lose">Lose weight</option>
            <option value="maintain">Maintain weight</option>
            <option value="gain">Gain weight</option>
          </select>
        </div>

        <div className="ob-field">
          <label htmlFor="age">Age</label>
          <input
            type="number"
            id="age"
            className="ob-input"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="25"
            required
          />
        </div>

        <fieldset className="ob-field">
          <legend>Height</legend>
          <div className="ob-row">
            <input
              type="number"
              className="ob-input"
              aria-label="Height, feet"
              value={heightFt}
              onChange={(e) => setHeightFt(e.target.value)}
              placeholder="Feet"
              required
            />
            <input
              type="number"
              className="ob-input"
              aria-label="Height, inches"
              value={heightIn}
              onChange={(e) => setHeightIn(e.target.value)}
              placeholder="Inches"
            />
          </div>
        </fieldset>

        <div className="ob-field">
          <label htmlFor="weight">Weight (lb)</label>
          <input
            type="number"
            id="weight"
            className="ob-input"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="176"
            required
          />
        </div>

        <div className="ob-field">
          <label htmlFor="sex">Sex</label>
          <select
            id="sex"
            className="ob-input"
            value={sex}
            onChange={(e) => setSex(e.target.value)}
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>

        {error && <p className="ob-error" role="alert">{error}</p>}

        <button type="submit" className="ob-submit" disabled={loading}>
          {loading ? "Saving..." : "Save and continue"}
        </button>
      </form>
    </div>
  );
}

export default Onboarding;