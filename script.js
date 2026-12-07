document.addEventListener("DOMContentLoaded", () => {
    const ALL_SYMBOLS = [
        "!", "@", "#", "$", "%", "^", "&",
        "*", "(", ")", "_", "+", "-", "=",
        "{", "}", "[", "]", "|", "\\", ":",
        ";", "\"", "'", "<", ">", ",", ".",
        "?", "/", "~", "`"
    ];

    const SAFE_SYMBOLS = ["!", "@", "#", "$", "%", "^", "&", "*", "_", "-", "+", "="];

    const CHAR_SETS = {
        upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        lower: "abcdefghijklmnopqrstuvwxyz",
        number: "0123456789"
    };

    const AMBIGUOUS_CHARS = /[O0Il1]/g;

    const PRESETS = {
        standard: {
            desc: "12~16자 범위 내에서 대소문자, 숫자, 일반 특수문자를 무작위 길이로 조합해요.",
            minLength: 12,
            maxLength: 16,
            upper: true,
            lower: true,
            number: true,
            special: true,
            symbols: ["!", "@", "#", "$", "%", "^", "&", "*", "_", "-", "+", "="],
            startLetter: false,
            noRepeat: true,
            noSequence: true,
            noAmbiguous: false
        },
        gov: {
            desc: "정부24·공공기관 맞춤: 10~15자 범위, 영문 시작 필수, 금지 특수문자(< > \\ ' \" ;)를 뺐어요.",
            minLength: 10,
            maxLength: 15,
            upper: true,
            lower: true,
            number: true,
            special: true,
            symbols: ["!", "@", "#", "$", "%", "^", "&", "*", "(", ")", "_", "-", "+", "="],
            startLetter: true,
            noRepeat: true,
            noSequence: true,
            noAmbiguous: false
        },
        bank: {
            desc: "은행·증권사 맞춤: 10~12자 범위, 연속·반복 문자와 헷갈리는 글자를 엄격히 걸러내요.",
            minLength: 10,
            maxLength: 12,
            upper: false,
            lower: true,
            number: true,
            special: true,
            symbols: ["!", "@", "#", "$", "%", "^", "&", "*"],
            startLetter: true,
            noRepeat: true,
            noSequence: true,
            noAmbiguous: true
        },
        naver: {
            desc: "네이버·카카오 맞춤: 12~16자 범위, 국내 포털에서 잘 통과되는 특수문자만 골랐어요.",
            minLength: 12,
            maxLength: 16,
            upper: true,
            lower: true,
            number: true,
            special: true,
            symbols: ["!", "@", "#", "$", "%", "^", "&", "*", "_", "-", "~"],
            startLetter: false,
            noRepeat: true,
            noSequence: true,
            noAmbiguous: false
        },
        aws: {
            desc: "AWS·클라우드 콘솔 맞춤: 20~28자 범위, 전체 특수문자 키캡을 모두 쓰는 철통 보안이에요.",
            minLength: 20,
            maxLength: 28,
            upper: true,
            lower: true,
            number: true,
            special: true,
            symbols: [...ALL_SYMBOLS],
            startLetter: false,
            noRepeat: true,
            noSequence: false,
            noAmbiguous: false
        },
        pin: {
            desc: "간편결제·잠금화면용 6자리 고정 숫자 PIN (123이나 777 같은 쉬운 배열 제외).",
            minLength: 6,
            maxLength: 6,
            upper: false,
            lower: false,
            number: true,
            special: false,
            symbols: [],
            startLetter: false,
            noRepeat: true,
            noSequence: true,
            noAmbiguous: false
        }
    };

    const generatedPasswordEl = document.getElementById("generatedPassword");
    const mascotCharm = document.getElementById("mascotCharm");
    const refreshBtn = document.getElementById("refreshBtn");
    const copyBtn = document.getElementById("copyBtn");
    const openSaveModalBtn = document.getElementById("openSaveModalBtn");
    const strengthBar = document.getElementById("strengthBar");
    const strengthText = document.getElementById("strengthText");
    const entropyText = document.getElementById("entropyText");

    const presetGrid = document.getElementById("presetGrid");
    const presetDesc = document.getElementById("presetDesc");

    const minLengthSlider = document.getElementById("minLengthSlider");
    const maxLengthSlider = document.getElementById("maxLengthSlider");
    const sliderTrackActive = document.getElementById("sliderTrackActive");
    const lengthRangeBadge = document.getElementById("lengthRangeBadge");

    const optUpper = document.getElementById("optUpper");
    const optLower = document.getElementById("optLower");
    const optNumber = document.getElementById("optNumber");
    const optSpecial = document.getElementById("optSpecial");

    const specialCharsSection = document.getElementById("specialCharsSection");
    const symbolGrid = document.getElementById("symbolGrid");
    const selectAllSymbolsBtn = document.getElementById("selectAllSymbols");
    const selectSafeSymbolsBtn = document.getElementById("selectSafeSymbols");

    const ruleStartLetter = document.getElementById("ruleStartLetter");
    const ruleNoRepeat = document.getElementById("ruleNoRepeat");
    const ruleNoSequence = document.getElementById("ruleNoSequence");
    const ruleNoAmbiguous = document.getElementById("ruleNoAmbiguous");

    const saveModal = document.getElementById("saveModal");
    const closeSaveModalBtn = document.getElementById("closeSaveModalBtn");
    const credentialSaveForm = document.getElementById("credentialSaveForm");
    const accountUsername = document.getElementById("accountUsername");
    const accountPassword = document.getElementById("accountPassword");
    const saveResultNotice = document.getElementById("saveResultNotice");
    const toastEl = document.getElementById("toast");

    let activeSymbols = new Set(SAFE_SYMBOLS);
    let toastTimer = null;

    function triggerMascotJiggle() {
        mascotCharm.classList.remove("jiggle");
        void mascotCharm.offsetWidth;
        mascotCharm.classList.add("jiggle");
    }

    function getSecureRandomInt(max) {
        const array = new Uint32Array(1);
        window.crypto.getRandomValues(array);
        return array[0] % max;
    }

    function getSecureRandomRange(min, max) {
        if (min >= max) return min;
        return min + getSecureRandomInt(max - min + 1);
    }

    function pickRandomChar(str) {
        return str[getSecureRandomInt(str.length)];
    }

    function shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = getSecureRandomInt(i + 1);
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function updateRangeUI(movedHandle) {
        let minVal = parseInt(minLengthSlider.value, 10);
        let maxVal = parseInt(maxLengthSlider.value, 10);

        if (minVal > maxVal) {
            if (movedHandle === "min") {
                maxVal = minVal;
                maxLengthSlider.value = maxVal;
            } else {
                minVal = maxVal;
                minLengthSlider.value = minVal;
            }
        }

        if (minVal >= 30) {
            minLengthSlider.style.zIndex = 4;
            maxLengthSlider.style.zIndex = 3;
        } else {
            minLengthSlider.style.zIndex = 3;
            maxLengthSlider.style.zIndex = 4;
        }

        const sliderMin = parseInt(minLengthSlider.min, 10);
        const sliderMax = parseInt(minLengthSlider.max, 10);
        const leftPercent = ((minVal - sliderMin) / (sliderMax - sliderMin)) * 100;
        const rightPercent = ((maxVal - sliderMin) / (sliderMax - sliderMin)) * 100;

        sliderTrackActive.style.left = `${leftPercent}%`;
        sliderTrackActive.style.width = `${rightPercent - leftPercent}%`;

        if (minVal === maxVal) {
            lengthRangeBadge.textContent = `${minVal}자 고정`;
        } else {
            lengthRangeBadge.textContent = `${minVal}자 ~ ${maxVal}자`;
        }
    }

    function renderSymbolButtons() {
        symbolGrid.innerHTML = "";
        ALL_SYMBOLS.forEach((sym) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "symbol-btn" + (activeSymbols.has(sym) ? " active" : "");
            btn.textContent = sym;
            btn.addEventListener("click", () => {
                if (activeSymbols.has(sym)) {
                    if (activeSymbols.size > 1) {
                        activeSymbols.delete(sym);
                    } else {
                        showToast("특수문자는 최소 1개 이상 켜두어야 해요.");
                        return;
                    }
                } else {
                    activeSymbols.add(sym);
                }
                renderSymbolButtons();
                generatePassword();
            });
            symbolGrid.appendChild(btn);
        });
    }

    function hasSequentialPattern(pwd) {
        const keyboards = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
        const lowerPwd = pwd.toLowerCase();

        for (let i = 0; i < lowerPwd.length - 2; i++) {
            const c1 = lowerPwd.charCodeAt(i);
            const c2 = lowerPwd.charCodeAt(i + 1);
            const c3 = lowerPwd.charCodeAt(i + 2);

            if ((c2 - c1 === 1 && c3 - c2 === 1) || (c1 - c2 === 1 && c2 - c3 === 1)) {
                return true;
            }

            const sub = lowerPwd.slice(i, i + 3);
            const revSub = sub.split("").reverse().join("");
            for (const row of keyboards) {
                if (row.includes(sub) || row.includes(revSub)) {
                    return true;
                }
            }
        }
        return false;
    }

    function hasRepeatedPattern(pwd) {
        return /(.)\1\1/.test(pwd);
    }

    function generatePassword() {
        const minLen = parseInt(minLengthSlider.value, 10);
        const maxLen = parseInt(maxLengthSlider.value, 10);
        const targetLength = getSecureRandomRange(minLen, maxLen);

        const useUpper = optUpper.checked;
        const useLower = optLower.checked;
        const useNumber = optNumber.checked;
        const useSpecial = optSpecial.checked && activeSymbols.size > 0;
        const noAmbiguous = ruleNoAmbiguous.checked;

        let upperPool = CHAR_SETS.upper;
        let lowerPool = CHAR_SETS.lower;
        let numberPool = CHAR_SETS.number;
        let specialPool = Array.from(activeSymbols).join("");

        if (noAmbiguous) {
            upperPool = upperPool.replace(AMBIGUOUS_CHARS, "");
            lowerPool = lowerPool.replace(AMBIGUOUS_CHARS, "");
            numberPool = numberPool.replace(AMBIGUOUS_CHARS, "");
        }

        const pools = [];
        if (useUpper && upperPool.length) pools.push(upperPool);
        if (useLower && lowerPool.length) pools.push(lowerPool);
        if (useNumber && numberPool.length) pools.push(numberPool);
        if (useSpecial && specialPool.length) pools.push(specialPool);

        if (pools.length === 0) {
            optLower.checked = true;
            pools.push(lowerPool);
        }

        const fullPool = pools.join("");
        const letterPool = (useUpper ? upperPool : "") + (useLower ? lowerPool : "");

        let bestCandidate = "";
        const maxAttempts = 200;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const chars = [];

            pools.forEach((pool) => {
                if (chars.length < targetLength) {
                    chars.push(pickRandomChar(pool));
                }
            });

            while (chars.length < targetLength) {
                chars.push(pickRandomChar(fullPool));
            }

            shuffleArray(chars);

            if (ruleStartLetter.checked && letterPool.length > 0) {
                if (!letterPool.includes(chars[0])) {
                    const letterIdx = chars.findIndex((ch) => letterPool.includes(ch));
                    if (letterIdx > 0) {
                        [chars[0], chars[letterIdx]] = [chars[letterIdx], chars[0]];
                    } else {
                        chars[0] = pickRandomChar(letterPool);
                    }
                }
            }

            const candidate = chars.join("");
            bestCandidate = candidate;

            if (ruleNoRepeat.checked && hasRepeatedPattern(candidate)) {
                continue;
            }
            if (ruleNoSequence.checked && hasSequentialPattern(candidate)) {
                continue;
            }

            break;
        }

        generatedPasswordEl.value = bestCandidate;
        updateStrengthMeter(bestCandidate, fullPool.length);
        triggerMascotJiggle();
    }

    function updateStrengthMeter(password, poolSize) {
        const entropy = Math.round(password.length * Math.log2(Math.max(poolSize, 1)));
        entropyText.textContent = `${password.length}자 · ${entropy} bits`;

        let label = "철통 보안 열쇠";
        let color = "var(--mint)";
        let width = "100%";

        if (entropy < 40) {
            label = "가벼운 열쇠 (PIN)";
            color = "var(--coral)";
            width = "32%";
        } else if (entropy < 65) {
            label = "무난한 열쇠";
            color = "var(--butter)";
            width = "62%";
        } else if (entropy < 90) {
            label = "튼튼한 열쇠";
            color = "var(--mint)";
            width = "84%";
        }

        strengthText.textContent = label;
        strengthBar.style.backgroundColor = color;
        strengthBar.style.width = width;
    }

    function applyPreset(presetKey) {
        const config = PRESETS[presetKey];
        if (!config) return;

        minLengthSlider.value = config.minLength;
        maxLengthSlider.value = config.maxLength;
        updateRangeUI("max");

        optUpper.checked = config.upper;
        optLower.checked = config.lower;
        optNumber.checked = config.number;
        optSpecial.checked = config.special;

        ruleStartLetter.checked = config.startLetter;
        ruleNoRepeat.checked = config.noRepeat;
        ruleNoSequence.checked = config.noSequence;
        ruleNoAmbiguous.checked = config.noAmbiguous;

        if (config.symbols.length > 0) {
            activeSymbols = new Set(config.symbols);
        }

        specialCharsSection.classList.toggle("disabled", !config.special);
        presetDesc.textContent = config.desc;

        renderSymbolButtons();
        generatePassword();
    }

    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove("show");
        }, 2200);
    }

    refreshBtn.addEventListener("click", generatePassword);

    copyBtn.addEventListener("click", async () => {
        const pwd = generatedPasswordEl.value;
        try {
            await navigator.clipboard.writeText(pwd);
            showToast("클립보드에 쏙 복사했어요!");
            triggerMascotJiggle();
        } catch (err) {
            generatedPasswordEl.select();
            document.execCommand("copy");
            showToast("비밀번호를 복사했어요!");
        }
    });

    presetGrid.addEventListener("click", (e) => {
        const chip = e.target.closest(".preset-chip");
        if (!chip) return;

        document.querySelectorAll(".preset-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        applyPreset(chip.dataset.preset);
    });

    minLengthSlider.addEventListener("input", () => {
        updateRangeUI("min");
        generatePassword();
    });

    maxLengthSlider.addEventListener("input", () => {
        updateRangeUI("max");
        generatePassword();
    });

    [optUpper, optLower, optNumber, optSpecial, ruleStartLetter, ruleNoRepeat, ruleNoSequence, ruleNoAmbiguous].forEach((el) => {
        el.addEventListener("change", () => {
            specialCharsSection.classList.toggle("disabled", !optSpecial.checked);
            generatePassword();
        });
    });

    selectAllSymbolsBtn.addEventListener("click", () => {
        activeSymbols = new Set(ALL_SYMBOLS);
        renderSymbolButtons();
        generatePassword();
    });

    selectSafeSymbolsBtn.addEventListener("click", () => {
        activeSymbols = new Set(SAFE_SYMBOLS);
        renderSymbolButtons();
        generatePassword();
    });

    openSaveModalBtn.addEventListener("click", () => {
        accountPassword.value = generatedPasswordEl.value;
        saveResultNotice.classList.add("hidden");
        saveModal.classList.remove("hidden");
        setTimeout(() => accountUsername.focus(), 100);
    });

    closeSaveModalBtn.addEventListener("click", () => {
        saveModal.classList.add("hidden");
    });

    saveModal.addEventListener("click", (e) => {
        if (e.target === saveModal) {
            saveModal.classList.add("hidden");
        }
    });

    credentialSaveForm.addEventListener("submit", (e) => {
        e.preventDefault();

        if (window.history && window.history.pushState) {
            window.history.pushState({ saved: true }, "", "#credential-saved");
        }

        if (window.PasswordCredential && navigator.credentials) {
            try {
                const cred = new window.PasswordCredential({
                    id: accountUsername.value.trim(),
                    password: accountPassword.value,
                    name: accountUsername.value.trim()
                });
                navigator.credentials.store(cred).catch(() => {});
            } catch (err) {
                // iOS Safari 등 폴백
            }
        }

        saveResultNotice.classList.remove("hidden");
        showToast("암호 저장 팝업을 호출했어요!");
    });

    applyPreset("standard");
});
