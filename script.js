document.addEventListener("DOMContentLoaded", () => {
    const ALL_SYMBOLS = [
        "!", "@", "#", "$", "%", "^", "&",
        "*", "(", ")", "_", "+", "-", "=",
        "{", "}", "[", "]", "|", "\\", ":",
        ";", "\"", "'", "<", ">", ",", ".",
        "?", "/", "~", "`"
    ];

    // 한국 웹사이트에서 거의 막지 않는 안전한 특수문자 집합
    const SAFE_SYMBOLS = ["!", "@", "#", "$", "%", "^", "&", "*", "_", "-", "+", "="];

    const CHAR_SETS = {
        upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        lower: "abcdefghijklmnopqrstuvwxyz",
        number: "0123456789"
    };

    const AMBIGUOUS_CHARS = /[O0Il1]/g;

    const PRESETS = {
        standard: {
            desc: "대소문자, 숫자, 일반 특수문자를 모두 포함하는 가장 안전한 기본 설정입니다.",
            length: 16,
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
            desc: "정부24/공공기관 스타일: 10~15자, 영문 시작 권장, 일부 특수문자(< > \\ ' \" ;) 제외 규칙입니다.",
            length: 12,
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
            desc: "국내 은행/증권사 스타일: 10~12자, 동일/연속 문자 엄격 제한, 호환 특수문자만 허용합니다.",
            length: 12,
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
            desc: "네이버/카카오/국내 포털 스타일: 12~16자, 대소문자+숫자+특수문자 조합입니다.",
            length: 14,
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
            desc: "AWS IAM / 클라우드 콘솔 스타일: 20자 이상, 전체 특수문자 풀을 활용하는 고강도 설정입니다.",
            length: 20,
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
            desc: "간편결제/기기 잠금용 6자리 숫자 PIN (연속 및 반복 숫자 제외).",
            length: 6,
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

    // DOM 요소 참조
    const generatedPasswordEl = document.getElementById("generatedPassword");
    const refreshBtn = document.getElementById("refreshBtn");
    const copyBtn = document.getElementById("copyBtn");
    const openSaveModalBtn = document.getElementById("openSaveModalBtn");
    const strengthBar = document.getElementById("strengthBar");
    const strengthText = document.getElementById("strengthText");
    const entropyText = document.getElementById("entropyText");

    const presetGrid = document.getElementById("presetGrid");
    const presetDesc = document.getElementById("presetDesc");

    const lengthSlider = document.getElementById("lengthSlider");
    const lengthValue = document.getElementById("lengthValue");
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

    // 모달 관련 요소
    const saveModal = document.getElementById("saveModal");
    const closeSaveModalBtn = document.getElementById("closeSaveModalBtn");
    const credentialSaveForm = document.getElementById("credentialSaveForm");
    const accountUsername = document.getElementById("accountUsername");
    const accountPassword = document.getElementById("accountPassword");
    const saveResultNotice = document.getElementById("saveResultNotice");
    const toastEl = document.getElementById("toast");

    let activeSymbols = new Set(SAFE_SYMBOLS);
    let toastTimer = null;

    // 암호학적 난수 추출 함수
    function getSecureRandomInt(max) {
        const array = new Uint32Array(1);
        window.crypto.getRandomValues(array);
        return array[0] % max;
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

    // 특수문자 버튼 그리드 초기화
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
                        showToast("최소 1개의 특수문자는 선택되어야 합니다.");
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

    // 연속 문자/숫자/키보드 패턴 검사
    function hasSequentialPattern(pwd) {
        const keyboards = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
        const lowerPwd = pwd.toLowerCase();

        for (let i = 0; i < lowerPwd.length - 2; i++) {
            const c1 = lowerPwd.charCodeAt(i);
            const c2 = lowerPwd.charCodeAt(i + 1);
            const c3 = lowerPwd.charCodeAt(i + 2);

            // 오름차순(123, abc) 또는 내림차순(321, cba)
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

    // 동일 문자 3회 연속 검사
    function hasRepeatedPattern(pwd) {
        return /(.)\1\1/.test(pwd);
    }

    // 비밀번호 생성 핵심 로직
    function generatePassword() {
        const length = parseInt(lengthSlider.value, 10);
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

        // 아무 옵션도 체크되지 않은 경우 소문자 기본 활성화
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

            // 각 활성화된 문자군에서 최소 1글자 보장
            pools.forEach((pool) => {
                if (chars.length < length) {
                    chars.push(pickRandomChar(pool));
                }
            });

            while (chars.length < length) {
                chars.push(pickRandomChar(fullPool));
            }

            shuffleArray(chars);

            // 첫 글자 영문 시작 규칙 적용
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
    }

    // 엔트로피 및 보안 강도 업데이트
    function updateStrengthMeter(password, poolSize) {
        const entropy = Math.round(password.length * Math.log2(Math.max(poolSize, 1)));
        entropyText.textContent = `${entropy} bits`;

        let label = "매우 강함";
        let color = "var(--success)";
        let width = "100%";

        if (entropy < 40) {
            label = "약함 (PIN/단순)";
            color = "var(--danger)";
            width = "30%";
        } else if (entropy < 65) {
            label = "보통";
            color = "var(--warning)";
            width = "60%";
        } else if (entropy < 90) {
            label = "강함";
            color = "var(--blue-primary)";
            width = "82%";
        }

        strengthText.textContent = `보안 강도: ${label}`;
        strengthBar.style.backgroundColor = color;
        strengthBar.style.width = width;
    }

    // 프리셋 적용
    function applyPreset(presetKey) {
        const config = PRESETS[presetKey];
        if (!config) return;

        lengthSlider.value = config.length;
        lengthValue.textContent = `${config.length}자`;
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

    // 토스트 메시지 표시
    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove("show");
        }, 2200);
    }

    // 이벤트 바인딩
    refreshBtn.addEventListener("click", generatePassword);

    copyBtn.addEventListener("click", async () => {
        const pwd = generatedPasswordEl.value;
        try {
            await navigator.clipboard.writeText(pwd);
            showToast("비밀번호가 클립보드에 복사되었습니다.");
        } catch (err) {
            generatedPasswordEl.select();
            document.execCommand("copy");
            showToast("비밀번호가 복사되었습니다.");
        }
    });

    presetGrid.addEventListener("click", (e) => {
        const chip = e.target.closest(".preset-chip");
        if (!chip) return;

        document.querySelectorAll(".preset-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        applyPreset(chip.dataset.preset);
    });

    lengthSlider.addEventListener("input", () => {
        lengthValue.textContent = `${lengthSlider.value}자`;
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

    // Apple 암호 / Chrome 비밀번호 관리자 저장 모달 제어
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

    // 브라우저 비밀번호 저장 배너 트리거
    credentialSaveForm.addEventListener("submit", (e) => {
        e.preventDefault();

        // History API로 URL 상태를 변경해 브라우저가 폼 제출 및 페이지 전환으로 인식하도록 유도
        if (window.history && window.history.pushState) {
            window.history.pushState({ saved: true }, "", "#credential-saved");
        }

        // Credential Management API 지원 브라우저(Chrome/Android 등) 추가 호출
        if (window.PasswordCredential && navigator.credentials) {
            try {
                const cred = new window.PasswordCredential({
                    id: accountUsername.value.trim(),
                    password: accountPassword.value,
                    name: accountUsername.value.trim()
                });
                navigator.credentials.store(cred).catch(() => {});
            } catch (err) {
                // 미지원 환경(iOS Safari 등)은 표준 form 제출 및 URL 전환으로 처리됨
            }
        }

        saveResultNotice.classList.remove("hidden");
        showToast("브라우저 암호 저장 요청 완료");
    });

    // 초기 실행
    applyPreset("standard");
});
