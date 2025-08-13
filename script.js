// Base prices for each mission type in caps
const basePrices = {
  escort: 500,
  recon: 700,
  raid: 1200,
  extraction: 1500,
  bounty: 1000,
  settlement: 1000,
  training: 600,
  custom: 1000
};

// Multipliers based on estimated value
const valueMultipliers = {
  low: 1,
  medium: 1.5,
  high: 2,
  ultra: 2.5
};

// Multipliers based on number of operators
const operatorsMultipliers = {
  1: 1,
  2: 1.5,
  3: 2,
  4: 2.5
};

// Utility function to update cost for a given form key
function updateCost(formKey) {
  const base = basePrices[formKey];
  // Estimated value
  const valueInput = document.querySelector(
    `input[name="value_${formKey}"]:checked`
  );
  const valueFactor = valueInput ? valueMultipliers[valueInput.value] : 1;
  // Mission duration
  const durationInput = document.querySelector(
    `input[name="duration_${formKey}"]:checked`
  );
  const duration = durationInput ? parseInt(durationInput.value, 10) : 1;
  // Operators
  const operatorsInput = document.querySelector(
    `input[name="operators_${formKey}"]:checked`
  );
  const operatorsFactor = operatorsInput
    ? operatorsMultipliers[operatorsInput.value]
    : 1;
  const total = Math.round(base * valueFactor * duration * operatorsFactor);
  const deposit = Math.round(total / 2);
  const costElement = document.getElementById(`${formKey}-cost`);
  if (costElement) {
    costElement.textContent = `Total Cost: ${total} caps — Deposit: ${deposit} caps`;
  }
}

// Initialize cost calculations and attach change listeners
function initCostCalculations() {
  const forms = [
    "escort",
    "recon",
    "raid",
    "extraction",
    "bounty",
    "settlement",
    "training",
    "custom"
  ];
  forms.forEach(key => {
    // Update cost on load
    updateCost(key);
    // Attach listeners to all relevant radio inputs
    const valueRadios = document.querySelectorAll(
      `input[name="value_${key}"]`
    );
    const durationRadios = document.querySelectorAll(
      `input[name="duration_${key}"]`
    );
    const operatorsRadios = document.querySelectorAll(
      `input[name="operators_${key}"]`
    );
    valueRadios.forEach(radio => {
      radio.addEventListener("change", () => updateCost(key));
    });
    durationRadios.forEach(radio => {
      radio.addEventListener("change", () => updateCost(key));
    });
    operatorsRadios.forEach(radio => {
      radio.addEventListener("change", () => updateCost(key));
    });
  });
}

// Run initialization after page load
document.addEventListener("DOMContentLoaded", initCostCalculations);