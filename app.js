(function () {
    const appearanceScoreMap = [4, 3, 2, 1, 0];
    const socialScoreMap = [0, 1, 2, 3];

    const appearanceForm = document.getElementById('appearanceForm');
    const socialForm = document.getElementById('socialForm');
    const appearanceResult = document.getElementById('appearanceResult');
    const socialResult = document.getElementById('socialResult');
    const tabButtons = Array.from(document.querySelectorAll('.tab-button'));
    const sections = Array.from(document.querySelectorAll('main > section'));
    const backToTopButton = document.getElementById('backToTop');
    const modal = document.getElementById('resultModal');
    const modalCard = modal ? modal.querySelector('.modal-card') : null;
    const modalTitleEl = document.getElementById('resultModalTitle');
    const modalContextEl = document.getElementById('resultModalContext');
    const modalMessageEl = document.getElementById('resultModalMessage');
    const modalCloseBtn = document.getElementById('resultModalCloseBtn');
    const modalActionBtn = document.getElementById('resultModalAction');
    const modalSuggestionsBox = document.getElementById('resultModalSuggestions');
    const modalSuggestionsList = document.getElementById('resultModalSuggestionsList');
    const calmToggle = document.getElementById('calmToggle');
    const calmOverlay = document.getElementById('calmOverlay');
    const appearanceProgressFill = document.getElementById('appearanceProgress');
    const appearanceProgressText = document.getElementById('appearanceProgressText');
    const socialProgressFill = document.getElementById('socialProgress');
    const socialProgressText = document.getElementById('socialProgressText');

    let lastFocusedElement = null;
    let backToTopHideTimer;

    const suggestionLibrary = {
        容貌焦慮症量表: {
            missing: [
                '逐題檢查尚未選擇的題目，可自上而下確認。',
                '若題目難以回答，可先選擇最貼近的感受，後續仍可調整。'
            ],
            high: [
                '記錄近期讓你感到焦慮的場景，嘗試與信任的朋友或專業人員分享。',
                '可安排與專業心理師或醫療人員諮詢，討論適合的療程或調整策略。',
                '每天安排一段時間練習自我接納的短句，建立正向自我對話。'
            ],
            mid: [
                '列出近期讓你較安心的外貌優點或被稱讚的時刻，提醒自己保持平衡視角。',
                '嘗試在日常安排放鬆或身體感受的練習，例如伸展、冥想。'
            ],
            low: [
                '維持良好的生活作息與身心保健，持續觀察情緒變化。',
                '若偶有不安，試著用書寫或語音紀錄方式梳理並正常化這些感受。'
            ],
            default: [
                '可與信任的朋友分享完成量表的感受，互相鼓勵。',
                '善用提醒或日曆安排自我照顧時段，養成長期習慣。'
            ]
        },
        社交恐懼症量表: {
            missing: [
                '尚未作答的題目會標註提示，請回到對應題目補上選項。',
                '若暫時無法回答，可先選擇最符合的程度，之後仍可修改。'
            ],
            high: [
                '建議與專業心理師討論治療方式（如暴露治療、認知行為療法）。',
                '與信任的朋友或家人練習角色扮演，逐步增加社交情境。',
                '建立自我安撫工具箱，例如呼吸練習或個人正向語句。'
            ],
            mid: [
                '嘗試設定小步調目標，例如在熟悉的人面前主動開口一次。',
                '記錄社交場合前後的情緒變化，找出讓自己安心的支持資源。'
            ],
            low: [
                '維持目前的社交節奏，必要時可提前準備可能的話題或流程。',
                '當感覺緊張時，練習慢慢呼吸或使用肌肉放鬆技巧。'
            ],
            default: [
                '完成量表後，可安排一個獎勵自己的活動，肯定勇氣。',
                '與朋友分享量表心得，交流彼此面對社交場合的經驗。'
            ]
        }
    };

    if (modalContextEl) {
        modalContextEl.style.display = 'none';
    }

    if (appearanceForm) {
        appearanceForm.addEventListener('submit', (event) => {
            event.preventDefault();
            handleAppearance();
        });
    }

    if (socialForm) {
        socialForm.addEventListener('submit', (event) => {
            event.preventDefault();
            handleSocial();
        });
    }

    if (tabButtons.length && sections.length) {
        tabButtons.forEach((button) => {
            button.addEventListener('click', () => {
                const targetId = button.dataset.target;
                if (!targetId) {
                    return;
                }
                toggleSection(targetId, button);
            });
            button.setAttribute('aria-pressed', String(button.classList.contains('active')));
        });
    }

    setupModal();
    setupBackToTop();
    setupCalmMode();

    const appearanceTracker = createProgressTracker(appearanceForm, appearanceProgressFill, appearanceProgressText);
    const socialTracker = createProgressTracker(socialForm, socialProgressFill, socialProgressText);

    function handleAppearance() {
        if (!appearanceForm) {
            return;
        }
        const selects = Array.from(appearanceForm.querySelectorAll('select'));
        clearMissing(selects);
        const missing = getMissing(selects);
        if (missing.length) {
            highlightMissing(selects, missing);
            appearanceTracker?.update?.();
            const firstMissingSelect = selects[missing[0] - 1];
            firstMissingSelect?.focus({ preventScroll: false });
            renderMessage(
                appearanceResult,
                `請先完成第 ${formatList(missing)} 題，才能計算總分。`,
                {
                    isError: true,
                    context: '容貌焦慮症量表',
                    severity: 'missing'
                }
            );
            return;
        }

        const total = selects.reduce((sum, select) => {
            const optionIndex = select.selectedIndex - 1;
            return sum + (optionIndex >= 0 ? appearanceScoreMap[optionIndex] : 0);
        }, 0);

        let advice;
        if (total >= 22) {
            advice = '總分達 22 分以上，顯示高度容貌焦慮風險，建議及早諮詢專業醫療或心理師。';
        } else if (total >= 14) {
            advice = '總分介於 14–22 分，建議與專業人員討論是否存在容貌焦慮相關困擾。';
        } else {
            advice = '總分 14 分以下，通常代表容貌焦慮程度較低，仍可持續留意自我狀態。';
        }

        let severity = 'low';
        if (total >= 22) {
            severity = 'high';
        } else if (total >= 14) {
            severity = 'mid';
        }

        appearanceTracker?.update?.();

        renderMessage(
            appearanceResult,
            `容貌焦慮症量表總分為 ${total} 分。${advice}`,
            {
                isError: false,
                context: '容貌焦慮症量表',
                severity,
                score: total
            }
        );
    }

    function handleSocial() {
        if (!socialForm) {
            return;
        }
        const selects = Array.from(socialForm.querySelectorAll('select'));
        clearMissing(selects);
        const missing = getMissing(selects);
        if (missing.length) {
            highlightMissing(selects, missing);
            socialTracker?.update?.();
            const firstMissingSelect = selects[missing[0] - 1];
            firstMissingSelect?.focus({ preventScroll: false });
            renderMessage(
                socialResult,
                `請先完成第 ${formatList(missing)} 題，才能計算總分。`,
                {
                    isError: true,
                    context: '社交恐懼症量表',
                    severity: 'missing'
                }
            );
            return;
        }

        const total = selects.reduce((sum, select) => {
            const optionIndex = select.selectedIndex - 1;
            return sum + (optionIndex >= 0 ? socialScoreMap[optionIndex] : 0);
        }, 0);

        let advice;
        if (total > 28) {
            advice = '超過 28 分代表非常嚴重的社交恐懼，務必儘速尋求專業協助。';
        } else if (total > 23) {
            advice = '分數介於 23–28 分屬於嚴重社交恐懼，建議與專業人員進一步評估。';
        } else if (total > 17) {
            advice = '分數介於 17–23 分顯示明顯社交恐懼，可考慮諮商或治療相關資源。';
        } else if (total >= 12) {
            advice = '分數介於 12–17 分為輕微到中度社交恐懼，可透過自助練習或諮詢獲得支持。';
        } else {
            advice = '12 分以下通常表示社交恐懼程度較低，仍可持續關注自身情緒反應。';
        }

        let severity = 'low';
        if (total >= 23) {
            severity = 'high';
        } else if (total >= 17) {
            severity = 'mid';
        }

        socialTracker?.update?.();

        renderMessage(
            socialResult,
            `社交恐懼症量表總分為 ${total} 分。${advice}`,
            {
                isError: false,
                context: '社交恐懼症量表',
                severity,
                score: total
            }
        );
    }

    function toggleSection(targetId, activeButton) {
        sections.forEach((section) => {
            section.classList.toggle('active', section.id === targetId);
        });
        tabButtons.forEach((button) => {
            const isActive = button === activeButton;
            button.classList.toggle('active', isActive);
            button.setAttribute('aria-pressed', String(isActive));
        });
        const targetSection = sections.find((section) => section.id === targetId);
        if (targetSection) {
            targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function getMissing(selects) {
        const missing = [];
        selects.forEach((select, index) => {
            if (!select.value) {
                missing.push(index + 1);
            }
        });
        return missing;
    }

    function renderMessage(container, message, options = {}) {
        const { isError = false, context = '', severity = 'default', score = null } = options;
        if (container) {
            container.classList.toggle('error', Boolean(isError));
            container.style.display = 'none';
            container.textContent = message;
        }
        showResultModal({
            title: isError ? '提醒' : '評估結果',
            context,
            message,
            isError,
            severity,
            score
        });
    }

    function formatList(numbers) {
        return numbers.join('、');
    }

    function createProgressTracker(form, fillEl, textEl) {
        if (!form || !fillEl || !textEl) {
            return null;
        }
        const selects = Array.from(form.querySelectorAll('select'));
        const total = selects.length;

        const update = () => {
            const answered = selects.filter((select) => select.value).length;
            const percent = total ? Math.round((answered / total) * 100) : 0;
            fillEl.style.width = total ? `${percent}%` : '0';
            if (!answered) {
                textEl.textContent = '尚未開始';
            } else if (answered < total) {
                textEl.textContent = `已完成 ${answered}/${total} 題（${percent}%）`;
            } else {
                textEl.textContent = '已完成全部題目';
            }
        };

        selects.forEach((select) => {
            select.addEventListener('change', () => {
                update();
                select.closest('.question')?.classList.remove('missing');
            });
        });

        form.addEventListener('reset', () => {
            setTimeout(() => {
                selects.forEach((select) => select.closest('.question')?.classList.remove('missing'));
                update();
            }, 0);
        });

        update();
        return { update, total, selects };
    }

    function highlightMissing(selects, missingIndices) {
        missingIndices.forEach((index) => {
            const select = selects[index - 1];
            select?.closest('.question')?.classList.add('missing');
        });
    }

    function clearMissing(selects) {
        selects.forEach((select) => {
            select.closest('.question')?.classList.remove('missing');
        });
    }

    function setupModal() {
        if (!modal || !modalCard) {
            return;
        }

        if (modalCloseBtn) {
            modalCloseBtn.addEventListener('click', hideResultModal);
        }

        if (modalActionBtn) {
            modalActionBtn.addEventListener('click', hideResultModal);
        }

        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                hideResultModal();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && modal.classList.contains('visible')) {
                hideResultModal();
            }
        });
    }

    function showResultModal({ title, context, message, isError, severity, score }) {
        if (!modal || !modalCard) {
            return;
        }
        lastFocusedElement = document.activeElement;
        modalCard.classList.toggle('error', Boolean(isError));
        if (modalTitleEl) {
            modalTitleEl.textContent = title;
        }
        if (modalContextEl) {
            if (context) {
                modalContextEl.textContent = context;
                modalContextEl.style.display = 'block';
            } else {
                modalContextEl.textContent = '';
                modalContextEl.style.display = 'none';
            }
        }
        if (modalMessageEl) {
            modalMessageEl.textContent = message;
        }

        if (modalSuggestionsBox && modalSuggestionsList) {
            const suggestions = getSuggestions(context, isError ? 'missing' : severity);
            if (suggestions && suggestions.length) {
                modalSuggestionsBox.hidden = false;
                modalSuggestionsList.innerHTML = '';
                suggestions.forEach((text) => {
                    const li = document.createElement('li');
                    li.textContent = text;
                    modalSuggestionsList.appendChild(li);
                });
            } else {
                modalSuggestionsBox.hidden = true;
                modalSuggestionsList.innerHTML = '';
            }
        }

        modal.classList.add('visible');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        const focusTarget = modalActionBtn || modalCloseBtn;
        if (focusTarget) {
            setTimeout(() => focusTarget.focus(), 0);
        }
    }

    function getSuggestions(context, severity) {
        const library = suggestionLibrary[context];
        if (!library) {
            return null;
        }
        if (severity && library[severity]) {
            return library[severity];
        }
        return library.default || null;
    }

    function hideResultModal() {
        if (!modal || !modalCard) {
            return;
        }
        modal.classList.remove('visible');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            setTimeout(() => {
                lastFocusedElement.focus({ preventScroll: true });
                lastFocusedElement = null;
            }, 0);
        }
    }

    function setupBackToTop() {
        if (!backToTopButton) {
            return;
        }

        const showBackToTop = () => {
            backToTopButton.classList.add('visible');
            backToTopButton.setAttribute('aria-hidden', 'false');
        };

        const hideBackToTop = () => {
            backToTopButton.classList.remove('visible');
            backToTopButton.setAttribute('aria-hidden', 'true');
        };

        const scheduleHide = () => {
            clearTimeout(backToTopHideTimer);
            backToTopHideTimer = setTimeout(() => {
                if (window.scrollY > 0) {
                    hideBackToTop();
                }
            }, 2000);
        };

        const updateBackToTop = () => {
            const shouldShow = window.scrollY > 200;
            if (shouldShow) {
                showBackToTop();
                scheduleHide();
            } else {
                clearTimeout(backToTopHideTimer);
                hideBackToTop();
            }
        };

        backToTopButton.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            clearTimeout(backToTopHideTimer);
            hideBackToTop();
        });

        window.addEventListener('scroll', updateBackToTop, { passive: true });
        updateBackToTop();
    }

    function setupCalmMode() {
        if (!calmToggle || !calmOverlay) {
            return;
        }
        let isCalm = false;

        const updateButton = () => {
            calmToggle.setAttribute('aria-pressed', String(isCalm));
            calmToggle.innerHTML = isCalm
                ? `<span class="icon" aria-hidden="true">🌤️</span>結束靜心`
                : `<span class="icon" aria-hidden="true">🧘</span>靜心模式`;
        };

        const applyState = () => {
            document.body.classList.toggle('calm-mode', isCalm);
            calmOverlay.classList.toggle('visible', isCalm);
            calmOverlay.setAttribute('aria-hidden', String(!isCalm));
            updateButton();
        };

        calmToggle.addEventListener('click', () => {
            isCalm = !isCalm;
            applyState();
            if (!isCalm) {
                calmToggle.focus({ preventScroll: true });
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && isCalm) {
                isCalm = false;
                applyState();
                calmToggle.focus({ preventScroll: true });
            }
        });

        calmOverlay.addEventListener('click', (event) => {
            if (event.target === calmOverlay) {
                isCalm = false;
                applyState();
                calmToggle.focus({ preventScroll: true });
            }
        });

        updateButton();
        calmOverlay.setAttribute('aria-hidden', 'true');
    }
})();
