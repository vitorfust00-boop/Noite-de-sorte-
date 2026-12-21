const STORAGE_KEY = "noite-de-sorte-balance";
const STARTING_BALANCE = 1000;
const suits = ["♠", "♥", "♦", "♣"];
const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
let balance = loadBalance();
let blackjack = { active: false, stake: 0, player: [], dealer: [] };

function loadBalance() {
  const storedBalance = localStorage.getItem(STORAGE_KEY);
  if (storedBalance === null) return STARTING_BALANCE;
  const saved = Number(storedBalance);
  return Number.isSafeInteger(saved) && saved >= 0 ? saved : STARTING_BALANCE;
}

function renderBalance() {
  document.querySelector("#balance").textContent = balance.toLocaleString("pt-BR");
  localStorage.setItem(STORAGE_KEY, String(balance));
}

function setMessage(selector, text, outcome = "") {
  const element = document.querySelector(selector);
  element.textContent = text;
  element.className = `result-message${outcome ? ` ${outcome}` : ""}`;
}

function getStake(selector) {
  const input = document.querySelector(selector);
  const stake = Number(input.value);
  if (!Number.isSafeInteger(stake) || stake < 1) {
    input.focus();
    return null;
  }
  if (stake > balance) {
    setMessage(`#${input.id.replace("-stake", "-message")}`, "Você não tem fichas suficientes.", "loss");
    input.focus();
    return null;
  }
  return stake;
}

function startBet(selector) {
  const stake = getStake(selector);
  if (stake === null) return null;
  balance -= stake;
  renderBalance();
  return stake;
}

function settle(stake, returnAmount) {
  balance += returnAmount;
  renderBalance();
  return returnAmount - stake;
}

function formatChips(amount) {
  return Math.abs(amount).toLocaleString("pt-BR");
}

document.querySelectorAll(".nav-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-button").forEach((item) => {
      item.classList.remove("active");
      item.removeAttribute("aria-current");
    });
    button.classList.add("active");
    button.setAttribute("aria-current", "page");
    document.querySelectorAll(".game-card").forEach((card) => card.classList.add("hidden"));
    document.querySelector(`#${button.dataset.game}-game`).classList.remove("hidden");
  });
});

document.querySelector("#roulette-bet").addEventListener("change", (event) => {
  document.querySelector("#number-field").hidden = event.target.value !== "number";
});

document.querySelector("#spin-button").addEventListener("click", () => {
  const stake = startBet("#roulette-stake");
  if (stake === null) return;
  const betType = document.querySelector("#roulette-bet").value;
  const chosenNumber = Number(document.querySelector("#roulette-number").value);
  if (betType === "number" && (!Number.isInteger(chosenNumber) || chosenNumber < 0 || chosenNumber > 36)) {
    balance += stake;
    renderBalance();
    setMessage("#roulette-message", "Escolha um número inteiro entre 0 e 36.", "loss");
    return;
  }

  const wheel = document.querySelector("#roulette-wheel");
  const resultElement = document.querySelector("#roulette-result");
  const button = document.querySelector("#spin-button");
  button.disabled = true;
  wheel.classList.remove("spinning");
  void wheel.offsetWidth;
  wheel.classList.add("spinning");
  setMessage("#roulette-message", "A roleta está girando…");
  const result = Math.floor(Math.random() * 37);
  const isRed = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(result);
  const color = result === 0 ? "verde" : isRed ? "vermelho" : "preto";
  const won = betType === "number" ? result === chosenNumber
    : betType === "red" ? isRed
      : betType === "black" ? result !== 0 && !isRed
        : betType === "odd" ? result !== 0 && result % 2 === 1
          : result !== 0 && result % 2 === 0;
  window.setTimeout(() => {
    resultElement.textContent = result;
    const profit = won ? settle(stake, stake * (betType === "number" ? 36 : 2)) : -stake;
    setMessage("#roulette-message", `Saiu ${result} ${color}. ${won ? `Você ganhou ${formatChips(profit)} fichas!` : `Você perdeu ${formatChips(profit)} fichas.`}`, won ? "win" : "loss");
    button.disabled = false;
  }, 850);
});

document.querySelector("#roll-button").addEventListener("click", () => {
  const stake = startBet("#dice-stake");
  if (stake === null) return;
  const first = Math.floor(Math.random() * 6) + 1;
  const second = Math.floor(Math.random() * 6) + 1;
  const total = first + second;
  const high = document.querySelector("#dice-pick").value === "high";
  const won = high ? total >= 8 : total <= 6;
  document.querySelector("#die-one").textContent = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][first - 1];
  document.querySelector("#die-two").textContent = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][second - 1];
  const profit = won ? settle(stake, stake * 2) : -stake;
  setMessage("#dice-message", `A soma foi ${total}. ${won ? `Você ganhou ${formatChips(profit)} fichas!` : `Você perdeu ${formatChips(profit)} fichas.`}`, won ? "win" : "loss");
});

document.querySelector("#flip-button").addEventListener("click", () => {
  const stake = startBet("#coin-stake");
  if (stake === null) return;
  const result = Math.random() < 0.5 ? "cara" : "coroa";
  const won = document.querySelector("#coin-pick").value === result;
  document.querySelector("#coin-face").textContent = result === "cara" ? "CARA" : "COROA";
  const profit = won ? settle(stake, stake * 2) : -stake;
  setMessage("#coin-message", `Deu ${result}. ${won ? `Você ganhou ${formatChips(profit)} fichas!` : `Você perdeu ${formatChips(profit)} fichas.`}`, won ? "win" : "loss");
});

function cardValue(card) {
  if (card.rank === "A") return 11;
  if (["J", "Q", "K"].includes(card.rank)) return 10;
  return Number(card.rank);
}

function handValue(hand) {
  let score = hand.reduce((total, card) => total + cardValue(card), 0);
  let aces = hand.filter((card) => card.rank === "A").length;
  while (score > 21 && aces > 0) {
    score -= 10;
    aces -= 1;
  }
  return score;
}

function drawCard() {
  return { rank: ranks[Math.floor(Math.random() * ranks.length)], suit: suits[Math.floor(Math.random() * suits.length)] };
}

function renderHand(hand, selector, hideHoleCard = false) {
  const container = document.querySelector(selector);
  container.replaceChildren();
  hand.forEach((card, index) => {
    const element = document.createElement("div");
    const hidden = hideHoleCard && index === 1;
    element.className = `playing-card${hidden ? " back" : ""}${["♥", "♦"].includes(card.suit) ? " red-suit" : ""}`;
    element.textContent = hidden ? "" : `${card.rank}${card.suit}`;
    container.append(element);
  });
}

function renderBlackjack(revealDealer = false) {
  renderHand(blackjack.player, "#player-cards");
  renderHand(blackjack.dealer, "#dealer-cards", !revealDealer && blackjack.active);
  document.querySelector("#player-score").textContent = blackjack.player.length ? handValue(blackjack.player) : "—";
  document.querySelector("#dealer-score").textContent = blackjack.dealer.length
    ? revealDealer || !blackjack.active ? handValue(blackjack.dealer) : cardValue(blackjack.dealer[0])
    : "—";
}

function setBlackjackControls(active) {
  document.querySelector("#deal-button").disabled = active;
  document.querySelector("#hit-button").disabled = !active;
  document.querySelector("#stand-button").disabled = !active;
}

function finishBlackjack(message, outcome, returnAmount = 0) {
  blackjack.active = false;
  settle(blackjack.stake, returnAmount);
  renderBlackjack(true);
  setBlackjackControls(false);
  setMessage("#blackjack-message", message, outcome);
}

document.querySelector("#deal-button").addEventListener("click", () => {
  const stake = startBet("#blackjack-stake");
  if (stake === null) return;
  blackjack = { active: true, stake, player: [drawCard(), drawCard()], dealer: [drawCard(), drawCard()] };
  renderBlackjack();
  setBlackjackControls(true);
  if (handValue(blackjack.player) === 21) {
    const natural = handValue(blackjack.dealer) !== 21;
    finishBlackjack(natural ? "Blackjack! Você ganhou 2,5× sua aposta." : "Blackjack dos dois lados — empate.", natural ? "win" : "", natural ? stake * 2.5 : stake);
  } else {
    setMessage("#blackjack-message", "Sua vez: peça uma carta ou pare.");
  }
});

document.querySelector("#hit-button").addEventListener("click", () => {
  if (!blackjack.active) return;
  blackjack.player.push(drawCard());
  renderBlackjack();
  const score = handValue(blackjack.player);
  if (score > 21) finishBlackjack("Passou de 21. Você perdeu esta rodada.", "loss");
  else if (score === 21) document.querySelector("#stand-button").click();
});

document.querySelector("#stand-button").addEventListener("click", () => {
  if (!blackjack.active) return;
  while (handValue(blackjack.dealer) < 17) blackjack.dealer.push(drawCard());
  const playerScore = handValue(blackjack.player);
  const dealerScore = handValue(blackjack.dealer);
  if (dealerScore > 21 || playerScore > dealerScore) finishBlackjack(`Você venceu! ${playerScore} contra ${dealerScore}.`, "win", blackjack.stake * 2);
  else if (playerScore === dealerScore) finishBlackjack(`Empate: ${playerScore} a ${dealerScore}.`, "", blackjack.stake);
  else finishBlackjack(`O crupiê venceu: ${dealerScore} contra ${playerScore}.`, "loss");
});

renderBalance();
renderBlackjack();
