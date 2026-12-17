const items = [
      { id: "apples", name: "Garden apples", icon: "🍎", cost: 8, value: 16 },
      { id: "mug", name: "Painted mug", icon: "☕", cost: 18, value: 34 },
      { id: "scarf", name: "Cozy scarf", icon: "🧣", cost: 28, value: 50 }
    ];
    const DAY_SECONDS = 60;
    let cash = 100;
    let quantities = Object.fromEntries(items.map(item => [item.id, 0]));
    let customerItem = null;
    let offer = 0;
    let timerId = null;
    let secondsLeft = DAY_SECONDS;
    let dayOpen = false;
    let waitingForCustomer = false;
    let dayNumber = 1;
    let dayCost = 0;
    let dayRevenue = 0;
    let daySales = 0;

    const money = amount => `$${amount}`;
    const itemList = document.querySelector("#item-list");
    const cashEl = document.querySelector("#cash");
    const totalCostEl = document.querySelector("#total-cost");
    const openButton = document.querySelector("#open-shop");
    const setupNotice = document.querySelector("#setup-notice");
    const acceptButton = document.querySelector("#accept");
    const moveButton = document.querySelector("#move-on");
    const counterButton = document.querySelector("#counter");
    const counterPrice = document.querySelector("#counter-price");
    const timerEl = document.querySelector("#timer");

    function renderItems() {
      itemList.innerHTML = items.map(item => `
        <div class="item">
          <div class="item-icon" aria-hidden="true">${item.icon}</div>
          <div><div class="item-name">${item.name}</div><div class="item-detail">Costs ${money(item.cost)} · Value ${money(item.value)}</div></div>
          <div class="qty" aria-label="Quantity of ${item.name}">
            <button type="button" data-id="${item.id}" data-change="-1" aria-label="Remove one ${item.name}">−</button>
            <output id="qty-${item.id}">${quantities[item.id]}</output>
            <button type="button" data-id="${item.id}" data-change="1" aria-label="Add one ${item.name}">+</button>
          </div>
        </div>`).join("");
      itemList.querySelectorAll("button").forEach(button => button.addEventListener("click", () => changeQuantity(button.dataset.id, Number(button.dataset.change))));
    }

    function changeQuantity(id, change) {
      const totalQuantity = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
      const item = items.find(entry => entry.id === id);
      const next = quantities[id] + change;
      if (next < 0 || (change > 0 && (totalQuantity >= 3 || setupCost() + item.cost > cash))) return;
      quantities[id] = next;
      document.querySelector(`#qty-${id}`).value = next;
      updateSetup();
    }

    function setupCost() {
      return items.reduce((sum, item) => sum + item.cost * quantities[item.id], 0);
    }

    function updateSetup() {
      const quantity = Object.values(quantities).reduce((sum, value) => sum + value, 0);
      totalCostEl.textContent = money(setupCost());
      openButton.disabled = quantity === 0;
      setupNotice.textContent = quantity >= 3 ? "You can put out up to 3 items today." : "";
    }

    function startShop() {
      dayCost = setupCost();
      dayRevenue = 0;
      daySales = 0;
      cash -= dayCost;
      cashEl.textContent = money(cash);
      document.querySelector("#setup-foot").classList.add("hidden");
      itemList.classList.add("hidden");
      document.querySelector("#setup-title").textContent = "Your storefront is open";
      document.querySelector("#window").textContent = items.filter(item => quantities[item.id] > 0).map(item => item.icon).join("  ");
      document.querySelector("#customer-sub").textContent = "Your selling day is underway.";
      document.querySelector("#status").textContent = "Choose whether to accept, counter, or move on.";
      dayOpen = true;
      secondsLeft = DAY_SECONDS;
      updateTimer();
      timerId = setInterval(() => {
        secondsLeft -= 1;
        updateTimer();
        if (secondsLeft <= 0) endDay();
      }, 1000);
      nextCustomer();
    }

    function updateTimer() {
      const mins = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
      const secs = (secondsLeft % 60).toString().padStart(2, "0");
      timerEl.textContent = `${mins}:${secs}`;
      timerEl.setAttribute("aria-label", `${secondsLeft} seconds remaining`);
    }

    function nextCustomer() {
      if (!dayOpen) return;
      const available = items.filter(item => quantities[item.id] > 0);
      if (!available.length) {
        waitingForCustomer = true;
        toggleActions(false);
        document.querySelector("#customer-heading").textContent = "Your shelves are empty";
        document.querySelector("#customer-sub").textContent = "Wait for the day to end.";
        document.querySelector("#quote").textContent = "You sold all the items you put out. The clock is still ticking.";
        document.querySelector("#offer-label").textContent = "No stock left";
        document.querySelector("#offer-price").textContent = "—";
        document.querySelector("#status").textContent = "";
        return;
      }
      waitingForCustomer = false;
      customerItem = available[Math.floor(Math.random() * available.length)];
      offer = Math.max(1, Math.round(customerItem.value * (0.55 + Math.random() * 0.15)));
      document.querySelector("#avatar").textContent = ["🧑‍🦱", "👩", "🧔", "👩‍🦰", "🧑🏽"][Math.floor(Math.random() * 5)];
      document.querySelector("#customer-heading").textContent = ["Maya stopped by", "A neighbor dropped in", "A passerby is browsing", "Jordan came in"][Math.floor(Math.random() * 4)];
      document.querySelector("#customer-sub").textContent = `Interested in your ${customerItem.name.toLowerCase()}. ${quantities[customerItem.id]} in stock.`;
      document.querySelector("#quote").textContent = `“Would you take ${money(offer)} for the ${customerItem.name.toLowerCase()}?”`;
      document.querySelector("#offer-label").textContent = `Their offer · value ${money(customerItem.value)}`;
      document.querySelector("#offer-price").textContent = money(offer);
      document.querySelector("#status").textContent = "Accept their offer, make a counter, or move on.";
      counterPrice.value = Math.max(offer + 1, customerItem.value);
      toggleActions(true);
    }

    function toggleActions(enabled) {
      acceptButton.disabled = !enabled;
      moveButton.disabled = !enabled;
      counterButton.disabled = !enabled;
      counterPrice.disabled = !enabled;
    }

    function acceptOffer() {
      if (!dayOpen || waitingForCustomer || !customerItem) return;
      cash += offer;
      quantities[customerItem.id] -= 1;
      dayRevenue += offer;
      daySales += 1;
      cashEl.textContent = money(cash);
      document.querySelector(`#qty-${customerItem.id}`).value = quantities[customerItem.id];
      document.querySelector("#status").textContent = `Sold for ${money(offer)}. ${quantities[customerItem.id]} ${customerItem.name.toLowerCase()} left.`;
      toggleActions(false);
      if (items.every(item => quantities[item.id] === 0)) {
        endDay("sold-out");
      } else {
        setTimeout(nextCustomer, 800);
      }
    }

    function makeCounter() {
      if (!dayOpen || waitingForCustomer || !customerItem) return;
      const counter = Math.floor(Number(counterPrice.value));
      if (!Number.isFinite(counter) || counter <= offer) {
        document.querySelector("#status").textContent = "Your counter needs to be higher than their offer.";
        return;
      }
      const canAccept = counter <= customerItem.value && Math.random() < 0.65;
      if (canAccept) {
        offer = counter;
        document.querySelector("#quote").textContent = `“Deal! I'll pay ${money(offer)} for it.”`;
        document.querySelector("#offer-price").textContent = money(offer);
        document.querySelector("#status").textContent = "Your push worked. Accept the sale or move on.";
        counterButton.disabled = true;
        counterPrice.disabled = true;
        return;
      }
      const improvedOffer = Math.min(customerItem.value, Math.max(offer + 1, Math.round((offer + Math.min(counter, customerItem.value)) / 2)));
      offer = improvedOffer;
      document.querySelector("#quote").textContent = `“That's a bit much. I can offer ${money(offer)} for the ${customerItem.name.toLowerCase()}.”`;
      document.querySelector("#offer-price").textContent = money(offer);
      document.querySelector("#status").textContent = "They countered. Accept, push again, or move on.";
      counterPrice.value = Math.max(offer + 1, customerItem.value);
    }

    function moveOn() {
      if (!dayOpen || waitingForCustomer) return;
      document.querySelector("#status").textContent = "Customer moved on. The next one is arriving…";
      toggleActions(false);
      setTimeout(nextCustomer, 800);
    }

    function endDay(reason = "time") {
      if (!dayOpen) return;
      dayOpen = false;
      clearInterval(timerId);
      toggleActions(false);
      timerEl.textContent = "00:00";
      document.querySelector("#customer-panel").classList.add("hidden");
      const results = document.querySelector("#day-results");
      results.classList.remove("hidden");
      const netProfit = dayRevenue - dayCost;
      const canRestock = cash >= Math.min(...items.map(item => item.cost));
      results.innerHTML = `
        <h2>${canRestock ? `Day ${dayNumber} complete` : "Game over"}</h2>
        ${reason === "sold-out" ? `<p class="sub">You sold out, so the day ended early.</p>` : ""}
        <div class="result-row"><span>Items sold</span><strong>${daySales}</strong></div>
        <div class="result-row"><span>Sales revenue</span><strong>${money(dayRevenue)}</strong></div>
        <div class="result-row"><span>Stocking costs</span><strong>−${money(dayCost)}</strong></div>
        <div class="result-row total"><span>Net profit</span><strong>${netProfit < 0 ? "−" : ""}${money(Math.abs(netProfit))}</strong></div>
        <div class="result-row"><span>Cash on hand</span><strong>${money(cash)}</strong></div>
        ${canRestock ? `<button class="primary" id="next-day">Prepare Day ${dayNumber + 1}</button>` : `<p class="status">You can't afford to put any items out for another day.</p>`}`;
      document.querySelector("#setup-title").textContent = canRestock ? "Day results" : "Shop closed";
      if (canRestock) document.querySelector("#next-day").addEventListener("click", prepareNextDay);
    }

    function prepareNextDay() {
      dayNumber += 1;
      quantities = Object.fromEntries(items.map(item => [item.id, 0]));
      document.querySelectorAll(".qty output").forEach(output => { output.value = 0; output.textContent = "0"; });
      document.querySelector("#day-label").textContent = `DAY ${dayNumber} · PRACTICE`;
      document.querySelector("#setup-title").textContent = `Set up Day ${dayNumber}`;
      document.querySelector("#day-results").classList.add("hidden");
      document.querySelector("#customer-panel").classList.remove("hidden");
      document.querySelector("#setup-foot").classList.remove("hidden");
      itemList.classList.remove("hidden");
      document.querySelector("#window").textContent = "Your shelf is waiting";
      document.querySelector("#customer-heading").textContent = "A customer is nearby";
      document.querySelector("#customer-sub").textContent = "Set up your storefront to begin.";
      document.querySelector("#quote").textContent = "Your next customer is just around the corner.";
      document.querySelector("#offer-label").textContent = "Their offer";
      document.querySelector("#offer-price").textContent = "—";
      document.querySelector("#timer").textContent = "01:00";
      updateSetup();
    }
    openButton.addEventListener("click", startShop);
    acceptButton.addEventListener("click", acceptOffer);
    moveButton.addEventListener("click", moveOn);
    counterButton.addEventListener("click", makeCounter);
    renderItems();
    updateSetup();





function resetGame() {
  clearInterval(timerId);
  cash = 100;
  quantities = Object.fromEntries(items.map(item => [item.id, 0]));
  customerItem = null;
  offer = 0;
  secondsLeft = DAY_SECONDS;
  dayOpen = false;
  waitingForCustomer = false;
  dayNumber = 1;
  dayCost = 0;
  dayRevenue = 0;
  daySales = 0;
  cashEl.textContent = money(cash);
  document.querySelector("#day-label").textContent = "DAY 1 · PRACTICE";
  document.querySelector("#setup-title").textContent = "Set up your storefront";
  document.querySelector("#setup-foot").classList.remove("hidden");
  itemList.classList.remove("hidden");
  document.querySelector("#day-results").classList.add("hidden");
  document.querySelector("#customer-panel").classList.remove("hidden");
  document.querySelector("#window").textContent = "Your shelf is waiting";
  document.querySelector("#customer-heading").textContent = "A customer is nearby";
  document.querySelector("#customer-sub").textContent = "Open the shop to see who stops by.";
  document.querySelector("#quote").textContent = "Your first customer is just around the corner.";
  document.querySelector("#offer-label").textContent = "Their offer";
  document.querySelector("#offer-price").textContent = "—";
  document.querySelector("#status").textContent = "";
  document.querySelector("#timer").textContent = "01:00";
  document.querySelectorAll(".qty output").forEach(output => { output.value = 0; output.textContent = "0"; });
  counterPrice.value = "";
  toggleActions(false);
  updateSetup();
}

document.querySelector("#reset-game").addEventListener("click", resetGame);
