const moneyFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const selectedDates = [];

const form = document.getElementById('pro-form');
const startInput = document.getElementById('pro-start');
const dateInput = document.getElementById('pro-date');
const chosenDates = document.getElementById('chosen-dates');

const today = new Date();
startInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

function formatCurrency(value) {
  return `${moneyFormatter.format(Math.round(Number(value) || 0))} Ar`;
}

function parseLocalDate(value) {
  return new Date(`${value}T00:00:00`);
}

function formatDate(date) {
  return date.toLocaleDateString('fr-FR');
}

function renderChosenDates() {
  chosenDates.innerHTML = '';

  selectedDates.forEach((dateText, index) => {
    const chip = document.createElement('div');
    chip.className = 'date-chip';
    chip.innerHTML = `
      <span>${formatDate(parseLocalDate(dateText))}</span>
      <button type="button" aria-label="Retirer cette date">×</button>
    `;

    chip.querySelector('button').addEventListener('click', () => {
      selectedDates.splice(index, 1);
      renderChosenDates();
    });

    chosenDates.appendChild(chip);
  });
}

function computeAmortization(principal, ratePercent, startDateText, dueDates) {
  const monthsCount = Math.max(1, dueDates.length);
  const rate = Number(ratePercent) / 100;
  let balance = Number(principal);
  let totalInterest = 0;
  const rows = [];

  const regularPrincipal = Math.floor(principal / monthsCount);
  const startDate = parseLocalDate(startDateText);

  dueDates.forEach((currentDueDate, monthIndex) => {
    let interest;

    if (monthIndex === 0) {
      const daysBetween = Math.max(
        1,
        Math.round((currentDueDate - startDate) / (1000 * 60 * 60 * 24)) + 1
      );
      interest = Math.ceil((balance * daysBetween * rate) / 30);
    } else {
      const previousDueDate = dueDates[monthIndex - 1];
      const daysBetween = Math.max(
        1,
        Math.round((currentDueDate - previousDueDate) / (1000 * 60 * 60 * 24))
      );
      interest = Math.ceil((balance * daysBetween * rate) / 30);
    }

    let principalPaid = regularPrincipal;
    if (monthIndex === monthsCount - 1) {
      principalPaid = principal - regularPrincipal * (monthsCount - 1);
    }

    const payment = principalPaid + interest;
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interest;

    rows.push({
      date: currentDueDate,
      payment: Math.round(payment),
      interest: Math.ceil(interest),
      principal: Math.round(principalPaid),
      balance: Math.round(balance),
    });
  });

  const totalPaid = principal + totalInterest;

  return {
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(totalPaid),
    rows,
  };
}

document.getElementById('add-date-btn').addEventListener('click', () => {
  const value = dateInput.value;
  if (!value) return;

  if (!selectedDates.includes(value)) {
    selectedDates.push(value);
    selectedDates.sort();
    renderChosenDates();
  }

  dateInput.value = '';
});

form.addEventListener('submit', event => {
  event.preventDefault();

  const principal = Number(document.getElementById('pro-amount').value);
  const ratePercent = Number(document.getElementById('pro-rate').value);
  const startDateText = startInput.value;

  if (!startDateText || selectedDates.length === 0) {
    alert('Choisissez au moins une date de remboursement.');
    return;
  }

  const startDate = parseLocalDate(startDateText);
  const validDates = selectedDates
    .map(parseLocalDate)
    .filter(date => date > startDate)
    .sort((a, b) => a - b);

  if (validDates.length === 0) {
    alert('Les dates choisies doivent être après la date de début.');
    return;
  }

  const result = computeAmortization(principal, ratePercent, startDateText, validDates);

  const scheduleBody = document.getElementById('pro-schedule');
  const scheduleFooter = document.getElementById('pro-footer');
  scheduleBody.innerHTML = '';
  scheduleFooter.innerHTML = '';

  result.rows.forEach((row, index) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${formatDate(row.date)}</td>
      <td>${formatCurrency(row.balance)}</td>
      <td>${formatCurrency(row.principal)}</td>
      <td>${formatCurrency(row.interest)}</td>
      <td>${formatCurrency(row.payment)}</td>
    `;
    scheduleBody.appendChild(tr);
  });

  const totalRow = document.createElement('tr');
  totalRow.innerHTML = `
    <td><strong>Total</strong></td>
    <td></td>
    <td></td>
    <td><strong>${formatCurrency(principal)}</strong></td>
    <td><strong>${formatCurrency(result.totalInterest)}</strong></td>
    <td><strong>${formatCurrency(result.totalPaid)}</strong></td>
  `;
  scheduleFooter.appendChild(totalRow);

  document.getElementById('pro-total-paid').textContent = formatCurrency(result.totalPaid);
  document.getElementById('pro-total-interest').textContent = formatCurrency(result.totalInterest);
  document.getElementById('pro-duration').textContent = `${validDates.length} famerenana`;

  document.getElementById('report-name').textContent =
    document.getElementById('pro-name').value.trim() || '—';
  document.getElementById('report-number').textContent =
    document.getElementById('pro-number').value.trim() || '—';
  document.getElementById('report-product').textContent =
    document.getElementById('pro-product').value.trim() || 'Productif';
  document.getElementById('report-rate').textContent = `${ratePercent}%`;
  document.getElementById('report-start').textContent = formatDate(startDate);
  document.getElementById('report-count').textContent = validDates.length;
});

document.getElementById('print-pro').addEventListener('click', () => window.print());
