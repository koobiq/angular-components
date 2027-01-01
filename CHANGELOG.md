# 21.4.0 (2026-12-30)

### Components

 * bug fix  align dropdown search background and full-width click area (#DS-5952) ([#2542](https://github.com/koobiq/angular-components/issues/2542)) ([739d0a6](https://github.com/koobiq/angular-components/commit/739d0a624fbbdb16f8cc426a670cf3f3a2fe7d5d))
 * bug fix  prevent hover effects during drag and resize (#DS-5463) ([#2550](https://github.com/koobiq/angular-components/issues/2550)) ([5f82830](https://github.com/koobiq/angular-components/commit/5f8283054e225593bb9557e3c8f2264b1c099dca))
 * feature  add adapter-derived input masks for datepicker and timepicker (#DS-5891) ([#2549](https://github.com/koobiq/angular-components/issues/2549)) ([316ebc3](https://github.com/koobiq/angular-components/commit/316ebc3f4b2efd58e5a191dcb7bd9dca4a4fe414))
 * feature  add prefixed flex layout utilities and a class migration (#DS-4758) ([#2521](https://github.com/koobiq/angular-components/issues/2521)) ([34b26cb](https://github.com/koobiq/angular-components/commit/34b26cb7eb2ae462e963764b663fb2d0d8010b1f))
 * feature  standardize component motion (#DS-5616) ([#2510](https://github.com/koobiq/angular-components/issues/2510)) ([ed08b7f](https://github.com/koobiq/angular-components/commit/ed08b7f612970b71de794baa8fdd24bb4af378b6))

### Koobiq

 * bug fix  **app-switcher:** prevent group toggle arrow from overlapping title without icon (#DS-5953) ([#2541](https://github.com/koobiq/angular-components/issues/2541)) ([2d54020](https://github.com/koobiq/angular-components/commit/2d54020c5e447d511f78a689615a5763e35f7c9e))
 * bug fix  **autocomplete:** ignore Shift + Up and Down when the panel is open (#DS-5639) ([#2546](https://github.com/koobiq/angular-components/issues/2546)) ([47abc26](https://github.com/koobiq/angular-components/commit/47abc2673f67560a86bf83a1f5ea2bc844382ee1))
 * bug fix  **checkbox, radio, toggle:** draw checked focus outline outside with offset (#DS-5655) ([#2570](https://github.com/koobiq/angular-components/issues/2570)) ([76cf0e3](https://github.com/koobiq/angular-components/commit/76cf0e3b74218aaa2ab9daae1db357720e9aff11))
 * bug fix  **core:** apply color-scheme for custom theme class names (#DS-5447) ([#2572](https://github.com/koobiq/angular-components/issues/2572)) ([dda246a](https://github.com/koobiq/angular-components/commit/dda246a96fdf2d0d56b084082ff3cdf189d144ad))
 * bug fix  **core:** carry rounded fraction into integer part in kbqRoundNumber (#DS-6019) ([#2582](https://github.com/koobiq/angular-components/issues/2582)) ([cb595ec](https://github.com/koobiq/angular-components/commit/cb595ecd4ce0ec4df5d2eac6ef366a5a036e5dc9))
 * bug fix  **core:** recheck overflow shadow after content shrinks (#DS-5914) ([#2545](https://github.com/koobiq/angular-components/issues/2545)) ([32dd1e2](https://github.com/koobiq/angular-components/commit/32dd1e253c389747dc7d901e6b75f735ef0938f4))
 * bug fix  **dropdown, popover, filter-bar:** keep trigger button active while overlay is open (#DS-4281) ([#2580](https://github.com/koobiq/angular-components/issues/2580)) ([4ad304a](https://github.com/koobiq/angular-components/commit/4ad304a0e6399f12e5e9d2c126c3691b8b3ce639))
 * bug fix  **file-upload:** add tooltips (#DS-5826) ([#2536](https://github.com/koobiq/angular-components/issues/2536)) ([d15dff0](https://github.com/koobiq/angular-components/commit/d15dff04cbd53874149382b9001228fed73d028e))
 * bug fix  **file-upload:** drop compact list min-height and extra bottom padding (#DS-5477) ([#2566](https://github.com/koobiq/angular-components/issues/2566)) ([e0e2d25](https://github.com/koobiq/angular-components/commit/e0e2d25b1528b527445f7da132ae3b4474337d6e))
 * bug fix  **filter-bar:** track option loops by index and re-apply selection in place (#DS-5568) ([#2579](https://github.com/koobiq/angular-components/issues/2579)) ([abb5940](https://github.com/koobiq/angular-components/commit/abb594033a9083301371a4793904f7df50f7f77b))
 * bug fix  **icon:** align icon button normal size with figma (#DS-5626) ([#2578](https://github.com/koobiq/angular-components/issues/2578)) ([fc6a5ed](https://github.com/koobiq/angular-components/commit/fc6a5ed9ed589f14fd8b3440e71f91b110f6e897))
 * bug fix  **markdown:** add class aliases to `th` and `p` with attributes (#DS-5975) ([#2559](https://github.com/koobiq/angular-components/issues/2559)) ([ec9cd07](https://github.com/koobiq/angular-components/commit/ec9cd07ab2449da0879419801e1290ba481dcebc))
 * bug fix  **markdown:** sanitize rendered HTML output (#DS-5972) ([#2551](https://github.com/koobiq/angular-components/issues/2551)) ([07b8341](https://github.com/koobiq/angular-components/commit/07b8341ffb86b41aead5511a7bb019b4d5b3a5b6))
 * bug fix  **radio:** declare theme tokens on a standalone radio button (#DS-5990) ([#2562](https://github.com/koobiq/angular-components/issues/2562)) ([1af2c28](https://github.com/koobiq/angular-components/commit/1af2c28ff079caee0c5036bec8fd3f6b286c1eec))
 * bug fix  **scrollbar:** keep default cursor on native scrollbar parts in textarea (#DS-5368) ([#2532](https://github.com/koobiq/angular-components/issues/2532)) ([d2e0d31](https://github.com/koobiq/angular-components/commit/d2e0d31eaddbeeec9ba13c4eee812a476ead0723))
 * bug fix  **select:** clear active state on recycled options under virtual scroll (#DS-3556) ([#2540](https://github.com/koobiq/angular-components/issues/2540)) ([c862e13](https://github.com/koobiq/angular-components/commit/c862e132ecd7a6e1ec98d98da368ce5531d08c70))
 * bug fix  **select:** expose host id and preserve explicit aria-labelledby (#DS-5687) ([#2569](https://github.com/koobiq/angular-components/issues/2569)) ([120e353](https://github.com/koobiq/angular-components/commit/120e353e28d04bfc83ce1af7c7009af41635dc42))
 * bug fix  **select:** open option tooltips to the side by default (#DS-5553) ([#2576](https://github.com/koobiq/angular-components/issues/2576)) ([8005141](https://github.com/koobiq/angular-components/commit/80051419f0c4522e45e9ae90913e34c3024e406e))
 * bug fix  **skills:** use migrations shipped with `@koobiq/components` for upgrades (#DS-5933) ([#2534](https://github.com/koobiq/angular-components/issues/2534)) ([1951305](https://github.com/koobiq/angular-components/commit/19513056a84dc6315fd5bfba1d524bcc91121fd3))
 * bug fix  **slider:** keep the grabbing cursor during drag (#DS-5955) ([#2522](https://github.com/koobiq/angular-components/issues/2522)) ([464dd2c](https://github.com/koobiq/angular-components/commit/464dd2cb876a166f794f4a1dea107eacf38475b1))
 * bug fix  **tabs:** adjust pagination padding (#DS-5677) ([#2557](https://github.com/koobiq/angular-components/issues/2557)) ([8f4fa57](https://github.com/koobiq/angular-components/commit/8f4fa5786bc3aa89c6f084dce2e9b3d64b25c29d))
 * feature  **code-block:** mark lines and text of a file and select lines by their numbers (#DS-5642) ([#2418](https://github.com/koobiq/angular-components/issues/2418)) ([8797574](https://github.com/koobiq/angular-components/commit/8797574bc290f75e3026d4fc25aa378720887e13))
 * feature  **content-panel:** add docked appearance (#DS-5684) ([#2554](https://github.com/koobiq/angular-components/issues/2554)) ([2739309](https://github.com/koobiq/angular-components/commit/27393094439cab8dbf218591b1e77ef55d278550))
 * feature  **core:** add kbqSafeArea for any pop-up trigger (#DS-5560) ([#2547](https://github.com/koobiq/angular-components/issues/2547)) ([a444859](https://github.com/koobiq/angular-components/commit/a444859458b8473d511ed03577eea4aa1197a841))
 * feature  **core:** add test id markers for internal component elements (#DS-3941) ([#2563](https://github.com/koobiq/angular-components/issues/2563)) ([0ca1eca](https://github.com/koobiq/angular-components/commit/0ca1eca2dbca194b5b9b4dceaa5993bafee6c61d))
 * feature  **markdown:** add normal and big article styles (#DS-2964) ([#2533](https://github.com/koobiq/angular-components/issues/2533)) ([f24e807](https://github.com/koobiq/angular-components/commit/f24e8073575c1d3a74a5a6624ef015fe708ffffc))
 * feature  **tags:** add clipboard support for tag input and tag autocomplete (#DS-5710) ([#2552](https://github.com/koobiq/angular-components/issues/2552)) ([50f099f](https://github.com/koobiq/angular-components/commit/50f099ff4147e171cf4b320cfe18961c3077e6c6))
 * feature  **tree,tree-select:** add virtual scroll support (#DS-5935) ([#2524](https://github.com/koobiq/angular-components/issues/2524)) ([ba4ab98](https://github.com/koobiq/angular-components/commit/ba4ab98627622d018df08cdc0992f58391dc98ea))
 * feature  **tree:** add updateNode to KbqTreeFlatDataSource to re-render nodes without collapsing (#DS-4240) ([#2539](https://github.com/koobiq/angular-components/issues/2539)) ([4690c4c](https://github.com/koobiq/angular-components/commit/4690c4cc20dc295ac4f471833afcec8eef864d04))
 * feature  **visual:** add kbq-visual for library pictures (#DS-2750) ([#2513](https://github.com/koobiq/angular-components/issues/2513)) ([8420ba2](https://github.com/koobiq/angular-components/commit/8420ba220bee774ddf263d5c3fabf564ceb4f558))

### Documentation

 * bug fix  redirect v21.koobiq.io to koobiq.io while 21 is current (#DS-5346) ([#2561](https://github.com/koobiq/angular-components/issues/2561)) ([b4a6866](https://github.com/koobiq/angular-components/commit/b4a6866052051348e900d6ce9f885c587aa42892))
 * docs  **ag-grid:** update the theme to 35 and add a tree data example (#DS-4973) (#2558) ([undefined](https://github.com/koobiq/angular-components/commit/49614619ae19fcca36b6cf0b5489fccfde7429cd))
 * docs  **dropdown:** add an example of right-aligned badges in menu items (#DS-5427) (#2523) ([undefined](https://github.com/koobiq/angular-components/commit/c1343667d9d0e391d2f17690273d95380f18d505))
 * docs  **select:** rename footer action row from Button to Action (#DS-3219) (#2537) ([undefined](https://github.com/koobiq/angular-components/commit/ab6ef3837dd184549505dd3b5e5a39f9c654ff56))
 * docs  **select:** update caption example with cybersecurity options and truncation (#DS-5569) (#2571) ([undefined](https://github.com/koobiq/angular-components/commit/9840b126beefd7e35a930b0e57fd27c68520c69b))
 * feature  show l10n tab in the example code block (#DS-5934) ([#2535](https://github.com/koobiq/angular-components/issues/2535)) ([f04beca](https://github.com/koobiq/angular-components/commit/f04beca188e8867b8caeb66c8345e19efd8914a5))
 * feature  split core API tabs for formatters and forms (#DS-3058) ([#2538](https://github.com/koobiq/angular-components/issues/2538)) ([09c1ff0](https://github.com/koobiq/angular-components/commit/09c1ff0a8d3c01c92eee7c63de3dc02e2734e2c5))

# 21.3.0 (2026-12-11)

### Components

 * bug fix  apply button and badge styles on standalone import (#DS-5501) ([#2495](https://github.com/koobiq/angular-components/issues/2495)) ([97761f3](https://github.com/koobiq/angular-components/commit/97761f34e5e472b37191e1a4b0e079ad3bb85a96))
 * feature  add a readonly state to datepicker and timepicker (#DS-5890) ([#2497](https://github.com/koobiq/angular-components/issues/2497)) ([08457e7](https://github.com/koobiq/angular-components/commit/08457e73ebf58e9d743e5d24db66ccd89495e275))
 * feature  support native button and link hosts for icon button, link, and tag remove (#DS-5363) ([#2517](https://github.com/koobiq/angular-components/issues/2517)) ([4eb191a](https://github.com/koobiq/angular-components/commit/4eb191a370fe247997cdff15ad0c70514c6e1176))

### Koobiq

 * bug fix  **code-block:** keep the actionbar keyboard focus ring unclipped (#DS-5900) ([#2481](https://github.com/koobiq/angular-components/issues/2481)) ([284404a](https://github.com/koobiq/angular-components/commit/284404ac73766d8250474dfc81da3109d8e26ada))
 * bug fix  **code-block:** set the base text color for unhighlighted code (#DS-5582) ([#2503](https://github.com/koobiq/angular-components/issues/2503)) ([4a014f2](https://github.com/koobiq/angular-components/commit/4a014f2eaa4ecc7f1e3e93eec68188f4b7c5e23d))
 * bug fix  **code-block:** use kbq-arrow-down-to-bracket_16 for download icon (#DS-5936) ([#2509](https://github.com/koobiq/angular-components/issues/2509)) ([fa1ff1d](https://github.com/koobiq/angular-components/commit/fa1ff1d1f0725bd8a28fd71a556ed73d21c3af9a))
 * bug fix  **datepicker:** keep the month list scrollable on a short viewport (#DS-5925) ([#2506](https://github.com/koobiq/angular-components/issues/2506)) ([2a42bdf](https://github.com/koobiq/angular-components/commit/2a42bdfcbbe69287acfc688aed393e67e993699d))
 * bug fix  **dropdown:** support keyboard navigation for items in child components (#DS-5480) ([#2460](https://github.com/koobiq/angular-components/issues/2460)) ([5f5a314](https://github.com/koobiq/angular-components/commit/5f5a3140d36be008f83033dd62aff283813f3326))
 * bug fix  **filter-bar:** keep the bar height when the reset button appears (#DS-5926) ([#2504](https://github.com/koobiq/angular-components/issues/2504)) ([45e8746](https://github.com/koobiq/angular-components/commit/45e8746c213cd95122072b44078ab53befe2ed0e))
 * bug fix  **list:** support interactive states and selected styling for kbq-list-item (#DS-5376) ([#2502](https://github.com/koobiq/angular-components/issues/2502)) ([654da84](https://github.com/koobiq/angular-components/commit/654da845f6941b261ba76eb1c6f19ae13b0b3e83))
 * bug fix  **select:** delegate custom trigger focus and align panel at viewport edge (#DS-5893) ([#2516](https://github.com/koobiq/angular-components/issues/2516)) ([660fdfd](https://github.com/koobiq/angular-components/commit/660fdfd856fdbe270b84b79faee0d96d00efe204))
 * bug fix  **sidepanel, modal, content-panel:** paint overflow shadows above scrolling body (#DS-5410) ([#2501](https://github.com/koobiq/angular-components/issues/2501)) ([403a62e](https://github.com/koobiq/angular-components/commit/403a62edbf7c3b7f253681e1a2f19a4bf60ee1b0))
 * bug fix  **sidepanel:** let close buttons work with disableClose ([#2520](https://github.com/koobiq/angular-components/issues/2520)) ([ea3a624](https://github.com/koobiq/angular-components/commit/ea3a6248c0d6ad0c3483172ae617d65c89137396))
 * bug fix  **tags:** preserve remove icon colors in invalid form fields (#DS-5377) ([#2507](https://github.com/koobiq/angular-components/issues/2507)) ([7308303](https://github.com/koobiq/angular-components/commit/73083036d6e7bb0d68ec07d93f42ef723ee97062))
 * bug fix  **toggle:** contain visually-hidden input in the layout (#DS-5898) ([#2493](https://github.com/koobiq/angular-components/issues/2493)) ([a6ca38a](https://github.com/koobiq/angular-components/commit/a6ca38acdb0c093e69340f39da6db659df59480f))
 * feature  **breadcrumbs:** add dropdownItemTemplate for collapsed items (#DS-3913) ([#2491](https://github.com/koobiq/angular-components/issues/2491)) ([39fa5f1](https://github.com/koobiq/angular-components/commit/39fa5f1ad625fd2f3775289269fceee59916e0fa))
 * feature  **clamped-text:** add overflow mode to clamped list (#DS-5637) ([#2452](https://github.com/koobiq/angular-components/issues/2452)) ([6874889](https://github.com/koobiq/angular-components/commit/68748898f462471da2bd31f87461f9db4eb2126e))
 * feature  **dropdown:** apply host-owned trigger icon states (#DS-3354) ([#2512](https://github.com/koobiq/angular-components/issues/2512)) ([f7fa772](https://github.com/koobiq/angular-components/commit/f7fa772b8ce93ea40c63147faedebfa9be9c0875))
 * feature  **file-upload:** project field label and error (#DS-5365) ([#2494](https://github.com/koobiq/angular-components/issues/2494)) ([1757a5f](https://github.com/koobiq/angular-components/commit/1757a5fcbe9706b0b32d635e62d05450566f5ce9))
 * feature  **filter-bar:** count multi-tree selection by leaves or branches (#DS-5413) ([#2505](https://github.com/koobiq/angular-components/issues/2505)) ([260ed54](https://github.com/koobiq/angular-components/commit/260ed5451f44bc5862d49299ba297739d20fa816))
 * feature  **sidepanel:** drag-resize left and right panels (#DS-2758) ([#2518](https://github.com/koobiq/angular-components/issues/2518)) ([b0d164e](https://github.com/koobiq/angular-components/commit/b0d164ed56f0b8e1deb864b997e6369eeab20e93))
 * feature  **slider:** add slider and input slider controls (#DS-5872) ([#2422](https://github.com/koobiq/angular-components/issues/2422)) ([4fe60cb](https://github.com/koobiq/angular-components/commit/4fe60cbb9e36780a52f0881334f3a21d34fdf6f3))
 * feature  **toast:** add showWithOptions with consumer injector support (#DS-3711) ([#2515](https://github.com/koobiq/angular-components/issues/2515)) ([d79348b](https://github.com/koobiq/angular-components/commit/d79348b8b4a08106ea1e38052b57ecf40deb880d))
 * feature  **tooltip:** add option to hide tooltip while sibling pop-up is open (#DS-5412) ([#2500](https://github.com/koobiq/angular-components/issues/2500)) ([4586b57](https://github.com/koobiq/angular-components/commit/4586b578092ec675221a979e577e3f1b3d1d8d6c))
 * feature  **tree:** use non-selectable rows as toggles (#DS-2566) ([#2498](https://github.com/koobiq/angular-components/issues/2498)) ([d19ba53](https://github.com/koobiq/angular-components/commit/d19ba53991ac83bc926f8f4a0210be9b49fc799f))

### Documentation

 * docs  document Koobiq code style (#DS-4615) (#2508) ([undefined](https://github.com/koobiq/angular-components/commit/2fdaf5ee672e6d08048e5f0b25f68067638b9bd0))

# 21.2.0 (2026-12-03)

### Components

 * bug fix  disable browser autocomplete on fields by default (#DS-5863) ([#2394](https://github.com/koobiq/angular-components/issues/2394)) ([30ecf05](https://github.com/koobiq/angular-components/commit/30ecf0584cc9aceb1072aa186b4030ab1b8b1fa8))

### Cli

 * bug fix  bundle chalk so CJS error paths print the CLI message (#DS-5876) ([#2483](https://github.com/koobiq/angular-components/issues/2483)) ([7d0f47d](https://github.com/koobiq/angular-components/commit/7d0f47dc3b1d0538af0a49ee8861b0fa7dfdf5f8))
 * bug fix  fallback to minor-specific lts tag when major lts is newer ([#2390](https://github.com/koobiq/angular-components/issues/2390)) ([94b9ce1](https://github.com/koobiq/angular-components/commit/94b9ce1130753289e102aa8dcb021b403129a389))

### Mcp

 * bug fix  read design-tokens v4 and resolve token values in get_token (#DS-5854) ([#2412](https://github.com/koobiq/angular-components/issues/2412)) ([164ed28](https://github.com/koobiq/angular-components/commit/164ed28315745e8cc465a459eb927536eee8b6c0))

### Koobiq

 * bug fix  **breadcrumbs:** show tooltip for items hidden in the dropdown (#DS-5849) ([#2415](https://github.com/koobiq/angular-components/issues/2415)) ([ce9f39e](https://github.com/koobiq/angular-components/commit/ce9f39ebe42325f05ed7d2f1c7dcf4ffd9ff7eca))
 * bug fix  **clamped-text:** proper localization of show-more label with count (#DS-5865) ([#2413](https://github.com/koobiq/angular-components/issues/2413)) ([ac78f38](https://github.com/koobiq/angular-components/commit/ac78f38264f9977c2fc1423f816a23582c5c8a64))
 * bug fix  **content-panel:** close on Escape after a click inside and confirm closing with `beforeClose` (#DS-5484) ([#2367](https://github.com/koobiq/angular-components/issues/2367)) ([a83d26b](https://github.com/koobiq/angular-components/commit/a83d26b13b4d8aa75dd99e1f63384fded1422914))
 * bug fix  **content-panel:** pad the bottom of the body when the panel has no footer (#DS-5502) ([#2376](https://github.com/koobiq/angular-components/issues/2376)) ([c467556](https://github.com/koobiq/angular-components/commit/c46755631d58e1c8c818671906c673ce13d462cf))
 * bug fix  **core:** relocate the shadow DOM overlay container when the resolved host changes (#DS-5922) ([#2484](https://github.com/koobiq/angular-components/issues/2484)) ([7a02314](https://github.com/koobiq/angular-components/commit/7a0231415d102484166294f3f3cb5684d0ed202c))
 * bug fix  **core:** replace the ad-hoc kbqPopoverPreventHide event flag with a WeakSet marker (#DS-5828) ([#2396](https://github.com/koobiq/angular-components/issues/2396)) ([813331e](https://github.com/koobiq/angular-components/commit/813331e2edcbf25d809a50a646041ad59e39daef))
 * bug fix  **datepicker, timepicker:** end the valueChanges subscription with the field and rebind on a swapped control (#DS-5902) ([#2461](https://github.com/koobiq/angular-components/issues/2461)) ([688350f](https://github.com/koobiq/angular-components/commit/688350f252e4b270f0cb3b26d95c828efb05a1b2))
 * bug fix  **datepicker,filter-bar:** name month and year lists, announce select-all state in multi-select pipe (#DS-5472) ([#2388](https://github.com/koobiq/angular-components/issues/2388)) ([3872016](https://github.com/koobiq/angular-components/commit/387201603b3cccdd724853821d3fb43b71afd332))
 * bug fix  **datepicker:** disable months past max when min and max share a year (#DS-5878) ([#2470](https://github.com/koobiq/angular-components/issues/2470)) ([4897863](https://github.com/koobiq/angular-components/commit/489786377b3e205a7bacfac9534e7677e6c8fc07))
 * bug fix  **deps:** move cross-spawn past the Windows command injection advisory ([#2476](https://github.com/koobiq/angular-components/issues/2476)) ([e0c6fb8](https://github.com/koobiq/angular-components/commit/e0c6fb8fa575e83ffab859894ecad23f565ee7b1))
 * bug fix  **examples:** add accessible names to icon-only buttons (#DS-5905) ([#2469](https://github.com/koobiq/angular-components/issues/2469)) ([10f9970](https://github.com/koobiq/angular-components/commit/10f9970e007baf6616a81d47c657b36295c40b64))
 * bug fix  **examples:** unsubscribe docs examples from locale changes (#DS-5904) ([#2464](https://github.com/koobiq/angular-components/issues/2464)) ([027efbe](https://github.com/koobiq/angular-components/commit/027efbe741937c46ae48687e755b08a856f9b440))
 * bug fix  **form-field:** dispose the tooltip overlay of `KbqPasswordToggle` and hide it with the parent pop-up (#DS-5829) ([#2389](https://github.com/koobiq/angular-components/issues/2389)) ([499206d](https://github.com/koobiq/angular-components/commit/499206d2ae6a16065a8602a54fd5f822373b52e1))
 * bug fix  **form-field:** hide placeholder and stepper in disabled fields (#DS-5835) ([#2393](https://github.com/koobiq/angular-components/issues/2393)) ([ea5d2c9](https://github.com/koobiq/angular-components/commit/ea5d2c9ba6bd450059d0e78a0374772d98e74929))
 * bug fix  **formatter:** stop `kbqRoundNumber` from showing tk-TM numbers 10 times larger (#DS-5831) ([#2416](https://github.com/koobiq/angular-components/issues/2416)) ([fefb9f7](https://github.com/koobiq/angular-components/commit/fefb9f7ff2836a1f0f3de27e92852d61fa3baa8e))
 * bug fix  **input,datepicker,timepicker:** tabular digits in fields with steppers (#DS-5789) ([#2408](https://github.com/koobiq/angular-components/issues/2408)) ([0e7127b](https://github.com/koobiq/angular-components/commit/0e7127b78da92dfd27be50665d91139554d7cad5))
 * bug fix  **input:** discard extra fraction separators on paste (#DS-5793) ([#2440](https://github.com/koobiq/angular-components/issues/2440)) ([20ba6b1](https://github.com/koobiq/angular-components/commit/20ba6b1a941f689b43b49fb97e96bd6491cd41fa))
 * bug fix  **input:** ignore non-numeric min/max bounds on the numeric validators (#DS-5815) ([#2395](https://github.com/koobiq/angular-components/issues/2395)) ([3ac2cda](https://github.com/koobiq/angular-components/commit/3ac2cda0024c2c0543e27d168d24b24b7102b74d))
 * bug fix  **input:** stop ellipsizing long values in one-line editable fields (#DS-5850) ([#2397](https://github.com/koobiq/angular-components/issues/2397)) ([e5d3183](https://github.com/koobiq/angular-components/commit/e5d318345f3bc7ceb41cb186015041c555c4d3d6))
 * bug fix  **link:** use text color for underlines (#DS-5153) ([#2453](https://github.com/koobiq/angular-components/issues/2453)) ([cdc3669](https://github.com/koobiq/angular-components/commit/cdc3669a093e5f3a481df9836ff5b86414dd01bc))
 * bug fix  **markdown:** preserve block layout in ordered lists (#DS-5414) ([#2443](https://github.com/koobiq/angular-components/issues/2443)) ([2296bb0](https://github.com/koobiq/angular-components/commit/2296bb01f6fbc6d9a98388f45135d377c1702c53))
 * bug fix  **modal:** do not inert the ancestors of a shadow host that holds the dialog (#DS-5920) ([#2485](https://github.com/koobiq/angular-components/issues/2485)) ([0eee379](https://github.com/koobiq/angular-components/commit/0eee379e6248df90e98a2688e71907b24b55d2ec))
 * bug fix  **modal:** emit afterClose when navigation closes the dialog (#DS-5924) ([#2486](https://github.com/koobiq/angular-components/issues/2486)) ([9a357be](https://github.com/koobiq/angular-components/commit/9a357bed46a623b6481d7fd992318076ba6a772e))
 * bug fix  **modal:** skip focus and focus-monitor work during server-side rendering (#DS-5827) ([#2411](https://github.com/koobiq/angular-components/issues/2411)) ([aeb0321](https://github.com/koobiq/angular-components/commit/aeb0321cdc908a4b919295fde5994db47ea8ffb6))
 * bug fix  **schematics:** icon replacement migration no longer corrupts current icon names (#DS-5833) ([#2372](https://github.com/koobiq/angular-components/issues/2372)) ([f785113](https://github.com/koobiq/angular-components/commit/f785113de1785d9d4cb7d9c10a46b3a06d16ab5c))
 * bug fix  **select,dropdown:** point the search field at the highlighted item and name it for screen readers (#DS-5489) ([#2401](https://github.com/koobiq/angular-components/issues/2401)) ([929904b](https://github.com/koobiq/angular-components/commit/929904bfef9daed01cde1786bb7dd7410e98d373))
 * bug fix  **select:** remove the selected-option background in multi-select dropdowns (#DS-5466) ([#2398](https://github.com/koobiq/angular-components/issues/2398)) ([0248ca4](https://github.com/koobiq/angular-components/commit/0248ca4ee4c27aba255690b633db0254c92becf8))
 * bug fix  **tree-select:** name the tag remove button after its value ([#2444](https://github.com/koobiq/angular-components/issues/2444)) ([11dfbd9](https://github.com/koobiq/angular-components/commit/11dfbd9eaa856b66108ca643972dc51b1da27913))
 * bug fix  **tree:** move focus to the rendered ancestor after a collapse from code (#DS-5877) ([#2463](https://github.com/koobiq/angular-components/issues/2463)) ([5c1fe01](https://github.com/koobiq/angular-components/commit/5c1fe01287728cbf96a7f5126513db5b48de2681))
 * bug fix  **tree:** recompute the toggle space of kbqTreeNodePadding when a reused row gains or loses its toggle (#DS-5897) ([#2426](https://github.com/koobiq/angular-components/issues/2426)) ([bdd57e9](https://github.com/koobiq/angular-components/commit/bdd57e94c8a7e8bf72e65e9af3db857aa3427d5d))
 * feature  **checkbox,toggle:** support two-way `checked` binding (#DS-5540) ([#2438](https://github.com/koobiq/angular-components/issues/2438)) ([011da80](https://github.com/koobiq/angular-components/commit/011da80fc165684851b61439bb2860342e37e970))
 * feature  **core:** custom optgroup label projection with a selected count (#DS-5867) ([#2406](https://github.com/koobiq/angular-components/issues/2406)) ([ecbdc08](https://github.com/koobiq/angular-components/commit/ecbdc08742b3923667c2a686e3ef7f22e11aa8b8))
 * feature  **datetime:** add `KbqDatetime` for entering a date and a time in one field (#DS-2549) ([#2378](https://github.com/koobiq/angular-components/issues/2378)) ([21e996b](https://github.com/koobiq/angular-components/commit/21e996b294bf91f267d9b2bd8e6585cfa79f904b))
 * feature  **dl:** add `kbqDtCaption` to show a caption under a term (#DS-4876) ([#2423](https://github.com/koobiq/angular-components/issues/2423)) ([7ab96a7](https://github.com/koobiq/angular-components/commit/7ab96a782878064a27f3c2bf466b1606e6e1ae3c))
 * feature  **examples:** validate that every docs example has an l10n.ts (#DS-4922) ([#2402](https://github.com/koobiq/angular-components/issues/2402)) ([f4733c8](https://github.com/koobiq/angular-components/commit/f4733c873635089b196a5928716ab77ad0c29533))
 * feature  **filter-bar:** add nameKey and name resolver for runtime localization (#DS-5764) ([#2371](https://github.com/koobiq/angular-components/issues/2371)) ([14c0a1b](https://github.com/koobiq/angular-components/commit/14c0a1b6fc0658666231a03fcd065c307af2c0b1))
 * feature  **form-field:** use fg-contrast for field and form labels (#DS-5258) ([#2404](https://github.com/koobiq/angular-components/issues/2404)) ([09197e1](https://github.com/koobiq/angular-components/commit/09197e13e64080ee3badc95247e248da61a5177c))
 * feature  **inline-edit:** unify horizontal padding (#DS-4476) ([#2445](https://github.com/koobiq/angular-components/issues/2445)) ([df6190b](https://github.com/koobiq/angular-components/commit/df6190bea104cb64f9e94cadcdd9a54845b08d65))
 * feature  **input:** add maxFractionDigits and fix minus handling (#DS-5792,#DS-5794) ([#2439](https://github.com/koobiq/angular-components/issues/2439)) ([907423d](https://github.com/koobiq/angular-components/commit/907423d19f1b5411e5cd1456986bdbe46f0d0022))
 * feature  **navbar:** hide overflow items behind a More button (#DS-5721) ([#2407](https://github.com/koobiq/angular-components/issues/2407)) ([3449bae](https://github.com/koobiq/angular-components/commit/3449bae3d6940c89d1f46e4e994b5c38336e29b1))
 * feature  **schematics:** map asset-android_24 to android_24 in deprecated-icons (#DS-3206) ([#2414](https://github.com/koobiq/angular-components/issues/2414)) ([950547d](https://github.com/koobiq/angular-components/commit/950547db48c26f75ffbc5b6088bc96cdd20d80da))
 * feature  **sidepanel,modal:** add canClose close guard (#DS-5478) ([#2420](https://github.com/koobiq/angular-components/issues/2420)) ([9a4827b](https://github.com/koobiq/angular-components/commit/9a4827b65644b6f6d541d21faa67938ccd56d40d))
 * feature  **skeleton:** add `animationDuration` input and `kbqSkeletonOptionsProvider` to set the wave speed (#DS-5433) ([#2409](https://github.com/koobiq/angular-components/issues/2409)) ([36eb09e](https://github.com/koobiq/angular-components/commit/36eb09e715e55de0f17fe126e636a9b02fa43928))

### Documentation

 * bug fix  pass the root tsconfig to the ts-node scripts ([#2487](https://github.com/koobiq/angular-components/issues/2487)) ([53aa944](https://github.com/koobiq/angular-components/commit/53aa944e1490cd74ac901d4d5efac3ef32f5e4cd))
 * bug fix  remove inner focus border on live example icon buttons ([#2428](https://github.com/koobiq/angular-components/issues/2428)) ([31e8645](https://github.com/koobiq/angular-components/commit/31e8645a31254fba516ac37418a7a0c948cac33d))
 * docs  **examples:** localized docs examples (#DS-4922) (#2354) ([undefined](https://github.com/koobiq/angular-components/commit/d907c4c5a412b010e5fca32d4bc1c4d3fd1f196f))
 * docs  **examples:** use security incidents in AG Grid examples (#DS-5451) (#2442) ([undefined](https://github.com/koobiq/angular-components/commit/bc1b7451891257399803010c1683b404089a994b))
 * docs  **input:** rewrite overview and examples (#DS-3564) (#2425) ([undefined](https://github.com/koobiq/angular-components/commit/4575009b6943cda3d427c6c4bbbbbf1fadd7c2f2))
 * docs  **modal:** add button-loading example (#DS-2764) (#2421) ([undefined](https://github.com/koobiq/angular-components/commit/4600647eb2640f5d64f4fac901fbe176d726a3e5))
 * docs  **modal:** add close confirmation to dirty form example (#DS-5478) (#2447) ([undefined](https://github.com/koobiq/angular-components/commit/3db622af787289798d31937331a837363f32abe0))
 * docs  **select:** document a custom option example (#DS-2197) (#2482) ([undefined](https://github.com/koobiq/angular-components/commit/777517828b12d23abc8e84e9ff344d9a9f4cce19))
 * docs  streamline agent and contributor guidance (#2479) ([undefined](https://github.com/koobiq/angular-components/commit/4250e2074e11e62df877dbb71a58c4dc2ae77444))
 * docs  **tree-select:** bring the docs page to parity with select (#DS-1582) (#2431) ([undefined](https://github.com/koobiq/angular-components/commit/3c2f281cde8be19b62fcd801eeb47d6f654d254a))
 * feature  add a header with theme and language switchers to the StackBlitz example (#DS-5889) ([#2405](https://github.com/koobiq/angular-components/issues/2405)) ([7d1fc27](https://github.com/koobiq/angular-components/commit/7d1fc27e796896fc22c517486bc7f83decc01214))
 * feature  link Angular, CDK and RxJS types on the API tab to their documentation (#DS-5653) ([#2410](https://github.com/koobiq/angular-components/issues/2410)) ([2e45bab](https://github.com/koobiq/angular-components/commit/2e45babbcd0426bddc4b306da3ff2fc4670f4e2b))
 * feature  search the next documentation in its own index (#DS-5841) ([#2455](https://github.com/koobiq/angular-components/issues/2455)) ([856fba7](https://github.com/koobiq/angular-components/commit/856fba7bc3d8ed4e230b102482feeb8d1b545c0c))
 * feature  serve documentation pages as Markdown for agents (#DS-5845) ([#2437](https://github.com/koobiq/angular-components/issues/2437)) ([2a20024](https://github.com/koobiq/angular-components/commit/2a200248678638ac7395f27be39be9f9569ee787))

# 21.1.0 (2026-11-13)

### Cli

 * feature  harden the release CLI — tests, build checks, argument review and guide (#DS-2067) ([#2342](https://github.com/koobiq/angular-components/issues/2342)) ([fc2b796](https://github.com/koobiq/angular-components/commit/fc2b7967f463976fe9b23d64914481791247a416))

### Koobiq

 * bug fix  **actions-panel,overflow-items:** bring hidden actions back when the panel gets room to grow (#DS-5859) ([#2348](https://github.com/koobiq/angular-components/issues/2348)) ([c02b6ce](https://github.com/koobiq/angular-components/commit/c02b6ce87eb4b9c139314884a5e5b3a06e126b54))
 * bug fix  **badge:** keep the label in the middle under a fractional page zoom (#DS-5756) ([#2324](https://github.com/koobiq/angular-components/issues/2324)) ([fc03e7a](https://github.com/koobiq/angular-components/commit/fc03e7a156c99885d5aea0e63b7473cc85739a97))
 * bug fix  **breadcrumbs:** keep the trail in place when the number of items changes (#DS-5724) ([#2278](https://github.com/koobiq/angular-components/issues/2278)) ([baa9ebd](https://github.com/koobiq/angular-components/commit/baa9ebdaf0de3a398879ee4be4e98724dccf1648))
 * bug fix  **checkbox, radio, toggle:** replace block elements with spans to hydrate inside a paragraph (#DS-5539) ([#2334](https://github.com/koobiq/angular-components/issues/2334)) ([2af265b](https://github.com/koobiq/angular-components/commit/2af265b620cc5f69241185c14109dc382ca4218d))
 * bug fix  **code-block:** hide the code around the floating actionbar on an opaque plate (#DS-2712) ([#2272](https://github.com/koobiq/angular-components/issues/2272)) ([1a1afeb](https://github.com/koobiq/angular-components/commit/1a1afeb3131f4ff378a16182d524508d88cad50f))
 * bug fix  **content-panel:** fit the card to the panel and keep the close button at the end of the header (#DS-5503) ([#2335](https://github.com/koobiq/angular-components/issues/2335)) ([3e7e022](https://github.com/koobiq/angular-components/commit/3e7e0225096faf3f150bac44ab23c80ca58b6612))
 * bug fix  **datepicker,timepicker:** reject invalid text on paste and drop, report it to the form on blur (#DS-5803) ([#2323](https://github.com/koobiq/angular-components/issues/2323)) ([58850ed](https://github.com/koobiq/angular-components/commit/58850ed07b332b5df154a32f9a17d83fbdb8dfc2))
 * bug fix  **examples:** compact Submit buttons and alerts that hide on input in the validation examples (#DS-4055) ([#2268](https://github.com/koobiq/angular-components/issues/2268)) ([82e0d1e](https://github.com/koobiq/angular-components/commit/82e0d1e8bf4fb8a8357a23915fbe8dc6c0782ef6))
 * bug fix  **inline-edit:** keep panel anchored to origin when viewport is tight (#DS-5857) ([#2356](https://github.com/koobiq/angular-components/issues/2356)) ([71bde2a](https://github.com/koobiq/angular-components/commit/71bde2af0a78f8659a28b59f47cdb1979b6173b2))
 * bug fix  **input:** cap number input at Number.MAX_SAFE_INTEGER (#DS-5787) ([#2276](https://github.com/koobiq/angular-components/issues/2276)) ([0b75f52](https://github.com/koobiq/angular-components/commit/0b75f52e190af68913af416c55a8036e4573320c))
 * bug fix  **modal:** truncate long title and caption without spaces with ellipsis (#DS-5869) ([#2373](https://github.com/koobiq/angular-components/issues/2373)) ([153a067](https://github.com/koobiq/angular-components/commit/153a0676771fa3da3feab1e9fdc53d9c7b4951cd))
 * bug fix  **notification-center:** use card surface for loading overlay (#DS-5825) ([#2317](https://github.com/koobiq/angular-components/issues/2317)) ([9d6d57f](https://github.com/koobiq/angular-components/commit/9d6d57f247bc2bfcb5f90565fdb4f01056eaabbc))
 * bug fix  **overflow-items:** keep items that fit at browser zoom and display scaling (#DS-5130) ([#2282](https://github.com/koobiq/angular-components/issues/2282)) ([5a83f5a](https://github.com/koobiq/angular-components/commit/5a83f5aa4baaaa2bdda14bff0618f08a74ccea21))
 * bug fix  **popover,tooltip:** keep centered arrows steady through the entrance animation (#DS-2467) ([#2347](https://github.com/koobiq/angular-components/issues/2347)) ([a4c188c](https://github.com/koobiq/angular-components/commit/a4c188c3f7e8475dbee0b16b4628cf308cbb9377))
 * bug fix  **schematics:** icon migrations accept a folder as --project, keep the kbq class and migrate mc-icon values (#DS-5638) ([#2277](https://github.com/koobiq/angular-components/issues/2277)) ([e27b61f](https://github.com/koobiq/angular-components/commit/e27b61f65ac784c4a8b92783d64b96cbd30daeaf))
 * bug fix  **search-expandable:** clear query before closing (#DS-5274) ([#2304](https://github.com/koobiq/angular-components/issues/2304)) ([eb48e01](https://github.com/koobiq/angular-components/commit/eb48e012b025c3482c6f5ded557f4129fb0887d0))
 * bug fix  **sidepanel:** close the sidepanel the kbqSidepanelClose button is rendered in (#DS-5356) ([#2328](https://github.com/koobiq/angular-components/issues/2328)) ([7a9a669](https://github.com/koobiq/angular-components/commit/7a9a669ca7e5ecb4cf197f1687d5eb26b3f45bea))
 * bug fix  **tabs:** fade out the edges of a scrolled vertical tab strip (#DS-5331) ([#2322](https://github.com/koobiq/angular-components/issues/2322)) ([fde1650](https://github.com/koobiq/angular-components/commit/fde1650c7b7684483f578e63d75e3d6f28a485ba))
 * bug fix  **textarea:** fit three rows in a resizable textarea and whole rows at `maxRows` (#DS-5648) ([#2355](https://github.com/koobiq/angular-components/issues/2355)) ([21cb5d3](https://github.com/koobiq/angular-components/commit/21cb5d3e343ae602d5050cfb10f8678bc79aaf4c))
 * bug fix  **toast:** wrap long action labels onto a new row (#DS-5871) ([#2366](https://github.com/koobiq/angular-components/issues/2366)) ([026460e](https://github.com/koobiq/angular-components/commit/026460e3291d94bedb7c37ba28c48b492637b640))
 * bug fix  **top-bar:** size the page title like big breadcrumbs (#DS-5577) ([#2326](https://github.com/koobiq/angular-components/issues/2326)) ([7cd5723](https://github.com/koobiq/angular-components/commit/7cd57230037cf085251f2d73273a64026af7816d))
 * bug fix  **tree:** build the rendered options on the server (#DS-5539) ([#2333](https://github.com/koobiq/angular-components/issues/2333)) ([a1729e4](https://github.com/koobiq/angular-components/commit/a1729e4837bdde154fd12f6ac1c72b666a9ceaf2))
 * feature  **clamped-text:** animate expanding and collapsing of clamped text and list (#DS-5644) ([#2259](https://github.com/koobiq/angular-components/issues/2259)) ([9319e19](https://github.com/koobiq/angular-components/commit/9319e194fea87ade31b59e5538c011961ec62439))
 * feature  **code-block:** number lines with a CSS counter instead of the highlight.js plugin ([#2297](https://github.com/koobiq/angular-components/issues/2297)) ([9855eb6](https://github.com/koobiq/angular-components/commit/9855eb69dc12e5deb006bbaa3099780b4ef8397e))
 * feature  **core:** sentence case option for relative dates (#DS-1229) ([#2343](https://github.com/koobiq/angular-components/issues/2343)) ([c28e019](https://github.com/koobiq/angular-components/commit/c28e019f3f5ecf9f58a604c870a51d9556b333e8))
 * feature  **filter-bar:** add captions and custom templates to tree pipes (#DS-5454) ([#2307](https://github.com/koobiq/angular-components/issues/2307)) ([ca9f505](https://github.com/koobiq/angular-components/commit/ca9f50566811f9d5a30b74369ca0d5ed47331c2c))
 * feature  **filter-bar:** add custom node templates for multi-tree-select (#DS-4865) ([#2306](https://github.com/koobiq/angular-components/issues/2306)) ([1e2e98c](https://github.com/koobiq/angular-components/commit/1e2e98c993d455cceb50584ed583f49e8edeb19c))
 * feature  **filter-bar:** collapsed-by-default mode for tree-select pipes (#DS-5455) ([#2312](https://github.com/koobiq/angular-components/issues/2312)) ([cf70c9b](https://github.com/koobiq/angular-components/commit/cf70c9b13e84cd04001c041246a55d3bbb617eb3))
 * feature  **filter-bar:** select-all counter next to "Select all" (#DS-3972) ([#2338](https://github.com/koobiq/angular-components/issues/2338)) ([04f0e20](https://github.com/koobiq/angular-components/commit/04f0e200b7b91e70fca461a6a704ae186649524e))
 * feature  **form-field:** derive `kbq-hint` size and disabled state from its control (#DS-3708) ([#2349](https://github.com/koobiq/angular-components/issues/2349)) ([7f29bf2](https://github.com/koobiq/angular-components/commit/7f29bf2296d5d80ed3733a794fe4cd18b47ea54b))
 * feature  **form-field:** show the required marker after kbq-label (#DS-3867) ([#2251](https://github.com/koobiq/angular-components/issues/2251)) ([5f38488](https://github.com/koobiq/angular-components/commit/5f3848897d0305b6e3d4975abe53bbbcee36a77c))
 * feature  **input:** add readonly state (#DS-5763) ([#2316](https://github.com/koobiq/angular-components/issues/2316)) ([4139d08](https://github.com/koobiq/angular-components/commit/4139d08e346ea7ce5487f9626229fbbf3b8dfc6d))
 * feature  **navbar:** custom content and components in items (#DS-5344, #DS-2719) ([#2336](https://github.com/koobiq/angular-components/issues/2336)) ([de46d3d](https://github.com/koobiq/angular-components/commit/de46d3de3f2a560a3a09d8559bfc33645733a605))
 * feature  **popover,tooltip:** center arrows on trigger (#DS-2467) ([#2327](https://github.com/koobiq/angular-components/issues/2327)) ([e706b5a](https://github.com/koobiq/angular-components/commit/e706b5a7519c6ef9514c69f6e5a93c7825b06e4d))
 * feature  **popover:** open at the click point (#DS-5359) ([#2305](https://github.com/koobiq/angular-components/issues/2305)) ([87394fa](https://github.com/koobiq/angular-components/commit/87394fa84b127789e78ecd2f8259b129e81649f4))
 * feature  **select:** add multiline options input (#DS-3000) ([#2325](https://github.com/koobiq/angular-components/issues/2325)) ([73025e7](https://github.com/koobiq/angular-components/commit/73025e757613a32ee5affa3b6157efb72b425f3e))
 * feature  **skills:** add Agent Skills and split the documentation for agents into linked files (#DS-5645) ([#2264](https://github.com/koobiq/angular-components/issues/2264)) ([e8e6cde](https://github.com/koobiq/angular-components/commit/e8e6cde03382fd2ef10613b903867def4322863f))
 * feature  **splitter:** support `vw` and `vh` panel sizes (#DS-5150) ([#2340](https://github.com/koobiq/angular-components/issues/2340)) ([a7e3309](https://github.com/koobiq/angular-components/commit/a7e33093afdfc97e4716a5cfcec6ec7a3667081b))
 * feature  **textarea:** add readonly state (#DS-5650) ([#2308](https://github.com/koobiq/angular-components/issues/2308)) ([4123a4b](https://github.com/koobiq/angular-components/commit/4123a4bc01757b22ddeb0486e21b24a4dcbd1266))
 * feature  **tree:** new filtering API with applyFilter and resetFilter, deprecate filterNodes and filterValue (#DS-2183) ([#2339](https://github.com/koobiq/angular-components/issues/2339)) ([8b70744](https://github.com/koobiq/angular-components/commit/8b70744fd0294c5d5c870f9c6d5aadafc3ac0858))

### Documentation

 * bug fix  open a page at the linked heading instead of past it (#DS-3455) ([#2265](https://github.com/koobiq/angular-components/issues/2265)) ([b1361c9](https://github.com/koobiq/angular-components/commit/b1361c9ef70dfe87063b9e7fb87654d8b334ed80))
 * bug fix  run StackBlitz examples on WebContainers with a lockfile (#DS-5802) ([#2311](https://github.com/koobiq/angular-components/issues/2311)) ([9df01aa](https://github.com/koobiq/angular-components/commit/9df01aaa0ac5be837131a900a4e0bfee18b125ed))
 * docs  **ag-grid:** load error example and skeleton cell renderer guidance (#DS-5659) (#2286) ([undefined](https://github.com/koobiq/angular-components/commit/80d5aa18b7d979688e60522a33033c96ce1cb833))
 * docs  bring `CONTRIBUTING.md` and contributor guides in line with the current process (#DS-5767) (#2377) ([undefined](https://github.com/koobiq/angular-components/commit/37c4008f9a6421aca5bb7d0e120af4594208fff9))
 * docs  **core:** hide keycodes from the API tab so the search indexes it again (#DS-5818) (#2309) ([undefined](https://github.com/koobiq/angular-components/commit/779c55eafd9ead910a69f2e4727abd6fc328111d))
 * docs  drop manual cdkScrollable on the sidepanel body (#DS-4192) (#2313) ([undefined](https://github.com/koobiq/angular-components/commit/7aa5856f43f405d50cfb74adc3c699ae81a69dc3))
 * docs  fix outdated pages, align en with ru and check both languages in CI (#DS-5674) (#2341) ([undefined](https://github.com/koobiq/angular-components/commit/44376d089a11f4d30440c8656f969376e315557d))
 * docs  **link:** bring the overview page in line with the proofread text (#DS-5797) (#2257) ([undefined](https://github.com/koobiq/angular-components/commit/909418e65145668a7892a23a385fb4f093a69a95))
 * docs  **typography:** recommend official font builds in the typography guide (#DS-5791) (#2252) ([undefined](https://github.com/koobiq/angular-components/commit/e61055c612aa4c2e36fcf6d623e004473d57a34e))
 * feature  give the examples tab its own group in the search results (#DS-5360) ([#2275](https://github.com/koobiq/angular-components/issues/2275)) ([ffba625](https://github.com/koobiq/angular-components/commit/ffba6255cc53c8a6a500fd0f896b98172e45258d))

## 21.0.1 (2026-10-28)

### Mcp

 * bug fix  read guides only from docs/guides, ship them in English only ([#2254](https://github.com/koobiq/angular-components/issues/2254)) ([30432f9](https://github.com/koobiq/angular-components/commit/30432f9791df61fc01495bf5c838cc50acaf66dc))

### Koobiq

 * bug fix  **code-block:** load the highlight.js core by default instead of the full bundle (#DS-5776) ([#2263](https://github.com/koobiq/angular-components/issues/2263)) ([788270c](https://github.com/koobiq/angular-components/commit/788270c85758dd6197d5c3b6a1791af789a73030))
 * bug fix  **schematics:** ship shared util chunks and load the build as CommonJS (#DS-5799) ([#2262](https://github.com/koobiq/angular-components/issues/2262)) ([9c00c31](https://github.com/koobiq/angular-components/commit/9c00c314f8844671ea3bc5d7556c9df2e107f643))
 * bug fix  **tree:** render selected rows at once and write a selection range in one change (#DS-5796) ([#2266](https://github.com/koobiq/angular-components/issues/2266)) ([7cabcf5](https://github.com/koobiq/angular-components/commit/7cabcf524e23ac75540836ee58a2fda7d41a707d))
 * feature  **tree:** add trackBy to tree controls to keep the expansion of rebuilt nodes (#DS-5785) ([#2253](https://github.com/koobiq/angular-components/issues/2253)) ([74b90ba](https://github.com/koobiq/angular-components/commit/74b90ba9dd869599c4f24fb5ad9fc3a4b7c83904))
 * performance  **icon:** skip the registry lookup for names nothing can resolve (#DS-5798) ([#2256](https://github.com/koobiq/angular-components/issues/2256)) ([74a8089](https://github.com/koobiq/angular-components/commit/74a8089a1825b37e3c0d7322a5d0c6d3f64478af))
 * performance  **tree:** keep tree-selection linear in the number of rows (#DS-5796) ([#2255](https://github.com/koobiq/angular-components/issues/2255)) ([ee9618a](https://github.com/koobiq/angular-components/commit/ee9618a795ddf47cbf3fe861bfe9acbdfb9c9772))

#### BREAKING CHANGES

 * **code-block:** load the highlight.js core by default instead of the full bundle (#DS-5776) ([#2263](https://github.com/koobiq/angular-components/issues/2263))

### Documentation

 * bug fix  serve empty state illustrations from @koobiq/visuals (#DS-5783) ([#2258](https://github.com/koobiq/angular-components/issues/2258)) ([31faa24](https://github.com/koobiq/angular-components/commit/31faa24de45d8abd92538029b58ade8d6ac21cb4))
 * docs  **link:** rewrite the overview page and the examples after the Figma spec (#DS-3539) (#2238) ([undefined](https://github.com/koobiq/angular-components/commit/38e12f374ed82d239334208204edebc20851879c))
 * docs  **username:** rework the docs examples: site, highlight, no last name, compact (#DS-5717) (#2261) ([undefined](https://github.com/koobiq/angular-components/commit/d7a957ba3927b2898a7d62efd8999503c5965e2a))

# 21.0.0 (2026-10-27)

### Components

 * bug fix  unresolvable peerDependencies break npm install (#DS-4889) ([#1853](https://github.com/koobiq/angular-components/issues/1853)) ([eaf942a](https://github.com/koobiq/angular-components/commit/eaf942a1e3715e8ef34b1596cbeffac042c61164))
 * feature  add a service for inspecting and managing saved state (#DS-3197) ([#1996](https://github.com/koobiq/angular-components/issues/1996)) ([dc07adc](https://github.com/koobiq/angular-components/commit/dc07adcd1eb7e43bf7ae2d504b4a289a922057d2))
 * feature  squircle corners where corner-shape is supported (#DS-4853) ([#2127](https://github.com/koobiq/angular-components/issues/2127)) ([95a9ae9](https://github.com/koobiq/angular-components/commit/95a9ae9cf9bc8a9ae943f609c2cfed865a7bc719))
 * feature  strip [@internal](https://github.com/internal) declarations from the published typings and type-check them in CI (#DS-5516) ([#2080](https://github.com/koobiq/angular-components/issues/2080)) ([f4efce1](https://github.com/koobiq/angular-components/commit/f4efce195a38882f7409c4cf3036e047b6db42c4))
 * feature  use KbqScrollbar (#DS-3584,#DS-4543) ([#1918](https://github.com/koobiq/angular-components/issues/1918)) ([08ff1ff](https://github.com/koobiq/angular-components/commit/08ff1fff4620363c77eaf185485ee86b97dd803b))
 * feature  use KbqScrollbarViewport in code-block, file-upload and vertical tabs (#DS-5453) ([#2034](https://github.com/koobiq/angular-components/issues/2034)) ([217caec](https://github.com/koobiq/angular-components/commit/217caec78fdcad037af0227bc8a0378459783237))
 * refactor  remove unused code (#DS-2196) ([#2188](https://github.com/koobiq/angular-components/issues/2188)) ([4f53479](https://github.com/koobiq/angular-components/commit/4f534793e23c47050e9fabd2d1705b5a7ac19412))

#### BREAKING CHANGES

 * add a service for inspecting and managing saved state (#DS-3197) ([#1996](https://github.com/koobiq/angular-components/issues/1996))
 * remove unused code (#DS-2196) ([#2188](https://github.com/koobiq/angular-components/issues/2188))
 * strip [@internal](https://github.com/internal) declarations from the published typings and type-check them in CI (#DS-5516) ([#2080](https://github.com/koobiq/angular-components/issues/2080))
 * unresolvable peerDependencies break npm install (#DS-4889) ([#1853](https://github.com/koobiq/angular-components/issues/1853))

### Cli

 * bug fix  pass the release tag message through stdin ([fb3befe](https://github.com/koobiq/angular-components/commit/fb3befe12ad026c8a248f54cc1942d282dccb694))
 * bug fix  render breaking changes and deprecations in the changelog ([#2247](https://github.com/koobiq/angular-components/issues/2247)) ([35e3f84](https://github.com/koobiq/angular-components/commit/35e3f8405a689c36a459e18f31e520263111cc74))
 * bug fix  skip released changelog entries, keep breaking `!` commits, unlink tickets, port the 20.x sections ([#2239](https://github.com/koobiq/angular-components/issues/2239)) ([7d57ac8](https://github.com/koobiq/angular-components/commit/7d57ac845e894aa3efb963b5d1d3dea4a92c0d99))
 * bug fix  stop staging a release when the commit or the branch push fails ([#2209](https://github.com/koobiq/angular-components/issues/2209)) ([9976565](https://github.com/koobiq/angular-components/commit/997656544fca01dbfc901d6c1e9022ae82c20fba))

### Mcp

 * feature  add the MCP server (#DS-5062) ([#2131](https://github.com/koobiq/angular-components/issues/2131)) ([9b8d4db](https://github.com/koobiq/angular-components/commit/9b8d4db04920509e73316029500c0197b3fbd8b9))

### Koobiq

 * bug fix  **actions-panel:** fade disabled buttons with opacity (#DS-5726) ([#2235](https://github.com/koobiq/angular-components/issues/2235)) ([8617d20](https://github.com/koobiq/angular-components/commit/8617d2079d8418c043dba024e5cde19d9c06184a))
 * bug fix  **actions-panel:** render the panel inside overlayContainer (#DS-5475) ([#2003](https://github.com/koobiq/angular-components/issues/2003)) ([a4d5960](https://github.com/koobiq/angular-components/commit/a4d59607053a5c4dcca1eee0bd0f710ca72e9e65))
 * bug fix  **app-switcher:** errors following a full review of the component (#DS-5386) ([#1804](https://github.com/koobiq/angular-components/issues/1804)) ([35781b4](https://github.com/koobiq/angular-components/commit/35781b42990825d8bb2fc142b5f4217f813e2129))
 * bug fix  **autocomplete:** errors following a full review of the component (#DS-5482) ([#1985](https://github.com/koobiq/angular-components/issues/1985)) ([53a210f](https://github.com/koobiq/angular-components/commit/53a210f8872d1d62eeaa7d5294c2ca126f312fb4))
 * bug fix  **badge:** errors following a full review of the component (#DS-5482) ([#1978](https://github.com/koobiq/angular-components/issues/1978)) ([e566570](https://github.com/koobiq/angular-components/commit/e5665701c87650a4589fa59aa6aefd29180965f8))
 * bug fix  **breadcrumbs:** errors following a full review of the component (#DS-5531) ([#2063](https://github.com/koobiq/angular-components/issues/2063)) ([0f1037f](https://github.com/koobiq/angular-components/commit/0f1037ff87c45d57b3d5ac7e0315fcec0e1643ff))
 * bug fix  **button-toggle:** errors following a full review of the component (#DS-5391) ([#1825](https://github.com/koobiq/angular-components/issues/1825)) ([ebdfb0a](https://github.com/koobiq/angular-components/commit/ebdfb0a29f83887c85e90faa297bd1d097fa2e0b))
 * bug fix  **button-toggle:** prevent NG0100 from an unresolved initial group value (#DS-2953) ([#1913](https://github.com/koobiq/angular-components/issues/1913)) ([17b7eea](https://github.com/koobiq/angular-components/commit/17b7eea7dbd72fcdaf8269ca84b7e11f453c12d2))
 * bug fix  **button:** apply the default color to every style (#DS-5374) ([#1813](https://github.com/koobiq/angular-components/issues/1813)) ([d941af7](https://github.com/koobiq/angular-components/commit/d941af781b8121995c6c354223cfafa6c94e1e27))
 * bug fix  **button:** drop aria-orientation from the button group ([#2208](https://github.com/koobiq/angular-components/issues/2208)) ([c9c196a](https://github.com/koobiq/angular-components/commit/c9c196a9bae36b6a3c357e2c3d2e08bea35e148c))
 * bug fix  **button:** errors following a full review of the component (#DS-5385) ([#1803](https://github.com/koobiq/angular-components/issues/1803)) ([4b71012](https://github.com/koobiq/angular-components/commit/4b710125f5ed5bf98f931cedb2352e046d4e4703))
 * bug fix  **button:** truncate the label with an ellipsis by default (#DS-5336) ([#1785](https://github.com/koobiq/angular-components/issues/1785)) ([d1cbda9](https://github.com/koobiq/angular-components/commit/d1cbda9445b71644ad620909aa0a32ccc0f8476e))
 * bug fix  **checkbox:** errors following a full review of the component (#DS-5482) ([#1984](https://github.com/koobiq/angular-components/issues/1984)) ([dec52b2](https://github.com/koobiq/angular-components/commit/dec52b29258bda951e4ca55248b6369ed62bf2f8))
 * bug fix  **clamped-text:** errors following a full review of the component (#DS-5531) ([#2092](https://github.com/koobiq/angular-components/issues/2092)) ([0a69dc8](https://github.com/koobiq/angular-components/commit/0a69dc84050b1f689605f3cd2e53826e8d7f37b6))
 * bug fix  **code-block, scrollbar, core:** stop forcing a layout per instance when hundreds of code blocks render at once ([#2203](https://github.com/koobiq/angular-components/issues/2203)) ([d3948ca](https://github.com/koobiq/angular-components/commit/d3948ca619827092f77c792535fe66d13ee16be9))
 * bug fix  **code-block:** errors following a full review of the component (#DS-5482) ([#1988](https://github.com/koobiq/angular-components/issues/1988)) ([b8e2a48](https://github.com/koobiq/angular-components/commit/b8e2a4889f16422e65b0524c5b98130bd268e207))
 * bug fix  **code-block:** hide the view-all button for code that fits maxHeight and keep its scroll focusable (#DS-3392) ([#2234](https://github.com/koobiq/angular-components/issues/2234)) ([47fcd54](https://github.com/koobiq/angular-components/commit/47fcd54486835e83376f0e0c17d34bc0a29d0564))
 * bug fix  **code-block:** load highlight.js in a root service and hydrate code blocks instead of skipping them (#DS-5546) ([#2173](https://github.com/koobiq/angular-components/issues/2173)) ([fa6be02](https://github.com/koobiq/angular-components/commit/fa6be027098fca1574fcee737893bc47d1969b10))
 * bug fix  **core, docs:** drop the .kbq-scrollbar build warning and the repeated docs generator runs (#DS-5570) ([#2147](https://github.com/koobiq/angular-components/issues/2147)) ([1ee746a](https://github.com/koobiq/angular-components/commit/1ee746ab9196b7e19160795b31d8cc42fe602538))
 * bug fix  **core:** theme service SSR support (#DS-5470) ([#1950](https://github.com/koobiq/angular-components/issues/1950)) ([d844f40](https://github.com/koobiq/angular-components/commit/d844f408372ae0cb09c32f263d07c875cab6ba23))
 * bug fix  **divider:** move the inputs to signals and render separator semantics (#DS-5482) ([#2079](https://github.com/koobiq/angular-components/issues/2079)) ([423903a](https://github.com/koobiq/angular-components/commit/423903ab2ba7a846774b7046bc632d70eefedc19))
 * bug fix  **dl:** errors following a full review of the component (#DS-5482) ([#1995](https://github.com/koobiq/angular-components/issues/1995)) ([509e31c](https://github.com/koobiq/angular-components/commit/509e31c5cf8c06e6874c3f49ca87c3c4617fc252))
 * bug fix  **docs, title:** render API code blocks as they come into view, measure kbq-title only while hovered ([#2212](https://github.com/koobiq/angular-components/issues/2212)) ([4bab508](https://github.com/koobiq/angular-components/commit/4bab508a2e3dcf2eab8e2cad4ad47dffbcd64308))
 * bug fix  **dropdown:** errors following a full review of the component ([#2016](https://github.com/koobiq/angular-components/issues/2016)) ([c90fc1b](https://github.com/koobiq/angular-components/commit/c90fc1b36e4b20007b286d564f15653cf20e5f68))
 * bug fix  **empty-state,file-upload:** errors following a full review of the component ([#2076](https://github.com/koobiq/angular-components/issues/2076)) ([1b233fe](https://github.com/koobiq/angular-components/commit/1b233fe143e53f810316b7f81f7ec775b79b184d))
 * bug fix  **file-upload:** errors following a full review of the component (#DS-5531) ([#2129](https://github.com/koobiq/angular-components/issues/2129)) ([6993a6b](https://github.com/koobiq/angular-components/commit/6993a6b4a6e0f44b82ac2b331844b8335efeca50))
 * bug fix  **filter-bar:** renaming a filter no longer saves its pending changes (#DS-4903) ([#1914](https://github.com/koobiq/angular-components/issues/1914)) ([bb8f019](https://github.com/koobiq/angular-components/commit/bb8f0194482ea465025166ebb5b4dc6997300471))
 * bug fix  **flag:** errors following a full review of the component (#DS-5531) ([#2089](https://github.com/koobiq/angular-components/issues/2089)) ([0439c1c](https://github.com/koobiq/angular-components/commit/0439c1c38c0dd52ee883bc54c47e21d0b37bba72))
 * bug fix  form field label for non labelable control ([#2135](https://github.com/koobiq/angular-components/issues/2135)) ([2d1644b](https://github.com/koobiq/angular-components/commit/2d1644b974247a1831a650e84d5cfb29508d8307))
 * bug fix  **form-field:** errors following a full review of the component (#DS-5392) ([#1826](https://github.com/koobiq/angular-components/issues/1826)) ([1944972](https://github.com/koobiq/angular-components/commit/1944972f9ced1ef5b4842e65465f2d2ff3ca8355))
 * bug fix  **icon:** duplicate svg after hydration ([#2190](https://github.com/koobiq/angular-components/issues/2190)) ([ae2a727](https://github.com/koobiq/angular-components/commit/ae2a727eaa78d0cf666d5d2bbea1f3c00d9e0fc5))
 * bug fix  **icon:** full review of the icon component (#DS-5531) ([#2156](https://github.com/koobiq/angular-components/issues/2156)) ([e2ba5bd](https://github.com/koobiq/angular-components/commit/e2ba5bd6a0f5edc46be0ecfa5efe4888fc775bab))
 * bug fix  **inline-edit:** errors following a full review of the component ([#2024](https://github.com/koobiq/angular-components/issues/2024)) ([3372529](https://github.com/koobiq/angular-components/commit/3372529ca9276b54863db80e3f07ace39d4e54f2))
 * bug fix  **inline-edit:** move focus to next tab stop on Tab out (#DS-5589) ([#2086](https://github.com/koobiq/angular-components/issues/2086)) ([98af193](https://github.com/koobiq/angular-components/commit/98af193984d7d2560c798a775ea7b34234922727))
 * bug fix  **input:** errors following a full review of the component ([#2124](https://github.com/koobiq/angular-components/issues/2124)) ([c4bd78c](https://github.com/koobiq/angular-components/commit/c4bd78cd59773b8b40e911d20ae6e2482e5725fa))
 * bug fix  **link:** errors following a full review of the component (#DS-5482) ([#1983](https://github.com/koobiq/angular-components/issues/1983)) ([1f78f31](https://github.com/koobiq/angular-components/commit/1f78f316278bd1cfff7d5c845e7a47614f5b3576))
 * bug fix  **loader-overlay:** errors following a full review of the component (#DS-5482) ([#1982](https://github.com/koobiq/angular-components/issues/1982)) ([cdc6855](https://github.com/koobiq/angular-components/commit/cdc6855df26206fb8621853e06a482afbc9ca463))
 * bug fix  **loader-overlay:** make the content behind the overlay inert and give the focus back after it (#DS-5505) ([#2206](https://github.com/koobiq/angular-components/issues/2206)) ([efdda28](https://github.com/koobiq/angular-components/commit/efdda2819e8ee72d7b84d2d14cbbc1b156e144f6))
 * bug fix  **markdown:** errors following a full review of the component (#DS-5482) ([#1981](https://github.com/koobiq/angular-components/issues/1981)) ([89dc649](https://github.com/koobiq/angular-components/commit/89dc64953d76f3c0aa61d65c6c58d97b102d5268))
 * bug fix  **markdown:** provide KbqMarkdownService in root so KbqMarkdown works without KbqMarkdownModule (#DS-5584) ([#2236](https://github.com/koobiq/angular-components/issues/2236)) ([aebef7b](https://github.com/koobiq/angular-components/commit/aebef7b9211db36588a944792d1a94e8328d180f))
 * bug fix  **modal:** errors following a full review of the component (#DS-5482) ([#2137](https://github.com/koobiq/angular-components/issues/2137)) ([4d81c23](https://github.com/koobiq/angular-components/commit/4d81c239f8c38ded044fe7f26dbc78cbb5acbcd8))
 * bug fix  **modal:** keep content in place when a scrollbar appears (#DS-4543) ([#2050](https://github.com/koobiq/angular-components/issues/2050)) ([b5e1e6f](https://github.com/koobiq/angular-components/commit/b5e1e6f287057edbe76534391e89469ecdd81079))
 * bug fix  **navbar:** errors following a full review of the component (#DS-5403) ([#1915](https://github.com/koobiq/angular-components/issues/1915)) ([26cf45d](https://github.com/koobiq/angular-components/commit/26cf45dff330eac84b877a9efa4e9f5bad20a3c0))
 * bug fix  **notification-center:** errors following a full review of the component ([#1943](https://github.com/koobiq/angular-components/issues/1943)) ([db97cbf](https://github.com/koobiq/angular-components/commit/db97cbf7f555e329067137a66700701ea9b2de60))
 * bug fix  npm-resolution fixture self-conflicts on every Angular patch release ([#1897](https://github.com/koobiq/angular-components/issues/1897)) ([651b06b](https://github.com/koobiq/angular-components/commit/651b06b2b90ac8cd9297ad791715bcf95a0a0f63))
 * bug fix  **popover:** errors following a full review of the component ([#1942](https://github.com/koobiq/angular-components/issues/1942)) ([5e7db14](https://github.com/koobiq/angular-components/commit/5e7db141a05cd20b5a34ac83e37d42c783f64da9))
 * bug fix  **progress-bar:** errors following a full review of the component (#DS-5531) ([#2154](https://github.com/koobiq/angular-components/issues/2154)) ([d7b36ea](https://github.com/koobiq/angular-components/commit/d7b36ea48f20e5eeb8378b554bb1234b6371130a))
 * bug fix  **progress-spinner:** errors following a full review of the component (#DS-5482) ([#1979](https://github.com/koobiq/angular-components/issues/1979)) ([a8a6be7](https://github.com/koobiq/angular-components/commit/a8a6be7ab5a9edbdf4da39da6dde547e4faabb4c))
 * bug fix  **radio:** errors following a full review of the component (#DS-5531) ([#2093](https://github.com/koobiq/angular-components/issues/2093)) ([789c184](https://github.com/koobiq/angular-components/commit/789c1840c06d6551bded4f8e6f58b588429c5f92))
 * bug fix  remove overlay z-index demotion from dropdown, select and popover (#DS-5288) ([#1788](https://github.com/koobiq/angular-components/issues/1788)) ([d91bbd9](https://github.com/koobiq/angular-components/commit/d91bbd98f84f8b8ed4297cc4a51f2def259c8f2d))
 * bug fix  **schematics:** treat a prefix unary read as a read in five signal migrations ([#2023](https://github.com/koobiq/angular-components/issues/2023)) ([2da9818](https://github.com/koobiq/angular-components/commit/2da981882b1e64027406fa3b1e5d7d3aab707ba0))
 * bug fix  **search-expandable:** errors following a full review of the component ([#1940](https://github.com/koobiq/angular-components/issues/1940)) ([0c38a65](https://github.com/koobiq/angular-components/commit/0c38a652efe05b5537c21caf09e4b2e59b5ef470))
 * bug fix  **select, tree-select:** cleaner keeps disabled options selected (#DS-5486) ([#2026](https://github.com/koobiq/angular-components/issues/2026)) ([621ef07](https://github.com/koobiq/angular-components/commit/621ef0719392be1abb6da95630023fbbb5d696df))
 * bug fix  **select:** errors following a full review of the component ([#1945](https://github.com/koobiq/angular-components/issues/1945)) ([1fd4a79](https://github.com/koobiq/angular-components/commit/1fd4a7993c6d73aa146a9ba2e3b9d55af64658c1))
 * bug fix  **sidepanel:** errors following a full review of the component ([#2027](https://github.com/koobiq/angular-components/issues/2027)) ([5f8635d](https://github.com/koobiq/angular-components/commit/5f8635d9b8cbdc91cdb494389a89367d974726b2))
 * bug fix  **split-button:** errors following a full review of the component ([#1939](https://github.com/koobiq/angular-components/issues/1939)) ([f8453fc](https://github.com/koobiq/angular-components/commit/f8453fcfdeaa71f463d6ffc12b6c04433bcf05b1))
 * bug fix  **table:** errors following a full review of the component (#DS-5482) ([#2075](https://github.com/koobiq/angular-components/issues/2075)) ([8d20fcc](https://github.com/koobiq/angular-components/commit/8d20fccc34efaa696e85c57f4667c4cad23e06f2))
 * bug fix  **tabs, input, datepicker, e2e:** stabilize the flaky unit and e2e tests ([#2227](https://github.com/koobiq/angular-components/issues/2227)) ([d4ab55f](https://github.com/koobiq/angular-components/commit/d4ab55f5dcaac4d73ecf31cf22b7706c55421ac5))
 * bug fix  **tabs:** errors following a full review of the component (#DS-5531) ([#2160](https://github.com/koobiq/angular-components/issues/2160)) ([f68a2da](https://github.com/koobiq/angular-components/commit/f68a2dad964904754170024af1cc9ffb866a897b))
 * bug fix  **tags:** errors following a full review of the component (#DS-5482) ([#1993](https://github.com/koobiq/angular-components/issues/1993)) ([95860b7](https://github.com/koobiq/angular-components/commit/95860b7d6458ed1037353055929e7afbb725d596))
 * bug fix  **textarea:** errors following a full review of the component (#DS-5482) ([#1990](https://github.com/koobiq/angular-components/issues/1990)) ([231a4b3](https://github.com/koobiq/angular-components/commit/231a4b3bea9149f1d7a758f0ef7d154d6df7f8e6))
 * bug fix  **time-range:** errors following a full review of the component (#DS-5531) ([#2158](https://github.com/koobiq/angular-components/issues/2158)) ([e48e2fe](https://github.com/koobiq/angular-components/commit/e48e2fe4e5ce5931fe30bfa35d14739281809e3b))
 * bug fix  **timepicker:** errors following a full review of the component (#DS-5482) ([#1992](https://github.com/koobiq/angular-components/issues/1992)) ([20468cf](https://github.com/koobiq/angular-components/commit/20468cf191bb0dc08769b396a2e3daf74072eb53))
 * bug fix  **timezone:** errors following a full review of the component (#DS-5531) ([#2155](https://github.com/koobiq/angular-components/issues/2155)) ([1a95fbe](https://github.com/koobiq/angular-components/commit/1a95fbe123a506d3bb4ad4b7747b318f112be95b))
 * bug fix  **title:** errors following a full review of the component ([#1938](https://github.com/koobiq/angular-components/issues/1938)) ([a31749c](https://github.com/koobiq/angular-components/commit/a31749c303a0032f647c9a2bd3769345720bbcb9))
 * bug fix  **toast:** errors following a full review of the component ([#1944](https://github.com/koobiq/angular-components/issues/1944)) ([e1464f9](https://github.com/koobiq/angular-components/commit/e1464f9970fc86b40cd3fa7cee23516ed0233b72))
 * bug fix  **toggle,radio:** keep the same height with and without a label (#DS-4293) ([#2033](https://github.com/koobiq/angular-components/issues/2033)) ([db32afa](https://github.com/koobiq/angular-components/commit/db32afa968111f30a84e436d98b163b8412eb6e0))
 * bug fix  **toggle:** errors following a full review of the component ([#2150](https://github.com/koobiq/angular-components/issues/2150)) ([abc90dd](https://github.com/koobiq/angular-components/commit/abc90dd9ef326d6092966bc78416f3c56055674e))
 * bug fix  **tooltip:** errors following a full review of the component ([#1941](https://github.com/koobiq/angular-components/issues/1941)) ([a65eb85](https://github.com/koobiq/angular-components/commit/a65eb851490acf7929db79114514398d2fe5dbab))
 * bug fix  **top-bar:** errors following a full review of the component (#DS-5482) ([#2032](https://github.com/koobiq/angular-components/issues/2032)) ([380de9a](https://github.com/koobiq/angular-components/commit/380de9ad0792d8d18f4f5b438db1f16625c62a63))
 * bug fix  **tree-select:** errors following a full review of the component ([#1947](https://github.com/koobiq/angular-components/issues/1947)) ([e6532c4](https://github.com/koobiq/angular-components/commit/e6532c45fafce24c4dfd39a1f90f3d60cd549472))
 * bug fix  **tree:** errors following a full review of the component ([#1946](https://github.com/koobiq/angular-components/issues/1946)) ([54512eb](https://github.com/koobiq/angular-components/commit/54512eb901068932fcc2d5fa0965d97632932a46))
 * bug fix  **tree:** roll the checkbox state up through each ancestor once (#DS-5779) ([#2221](https://github.com/koobiq/angular-components/issues/2221)) ([4f0bf33](https://github.com/koobiq/angular-components/commit/4f0bf330de069c650d84d7a4c5b617f28e958000))
 * bug fix  **username:** errors following a full review of the component (#DS-5531) ([#2090](https://github.com/koobiq/angular-components/issues/2090)) ([7312cd9](https://github.com/koobiq/angular-components/commit/7312cd9be27f7e53b7f53bb3d2a7f923d0a7ae36))
 * chore  **deps:** resolve all dependabot advisories and add audit checks ([#1823](https://github.com/koobiq/angular-components/issues/1823)) ([f7a4c1e](https://github.com/koobiq/angular-components/commit/f7a4c1e47b74afcd225fcde975144e4fa1303b23))
 * feature  angular 21, zoneless change detection, a signal-based api and no @angular/animations (#DS-5708) ([#2136](https://github.com/koobiq/angular-components/issues/2136)) ([75ef672](https://github.com/koobiq/angular-components/commit/75ef67281e98cbc04734c25154f8898232afe148))
 * feature  **autocomplete, tags, tooltip, popover, dropdown, core:** anchor pop-ups to the text caret (#DS-4857, #DS-4858) ([#2065](https://github.com/koobiq/angular-components/issues/2065)) ([1836192](https://github.com/koobiq/angular-components/commit/1836192897e61ea772f80dd7712642f35233dfe1))
 * feature  **checkbox, radio, toggle:** support `ErrorStateMatcher` and a `kbq-error` slot (#DS-5136) ([#2231](https://github.com/koobiq/angular-components/issues/2231)) ([f516440](https://github.com/koobiq/angular-components/commit/f516440b3de25fd856ab4df4370ea2443527accd))
 * feature  **core:** add `kbqDelayLoadingIndicator` to keep loading indicators from flashing (#DS-3620) ([#2172](https://github.com/koobiq/angular-components/issues/2172)) ([6eba9ff](https://github.com/koobiq/angular-components/commit/6eba9ffeefb2b94c0b2e622da821795c582ce573))
 * feature  **core:** render panels under a sticky top-bar and navbar with kbqOverlayLayer (#DS-2655) ([#2133](https://github.com/koobiq/angular-components/issues/2133)) ([06d065d](https://github.com/koobiq/angular-components/commit/06d065d8027a6463a5b0e31b1a1e4f49072fb1b0))
 * feature  **core:** set localization on a component instance (#DS-5180) ([#2031](https://github.com/koobiq/angular-components/issues/2031)) ([c64e277](https://github.com/koobiq/angular-components/commit/c64e2772c6b0d29369bda122cd0948c2bb2b5e9b))
 * feature  **core:** theme service refactor (#DS-3003) ([#1856](https://github.com/koobiq/angular-components/issues/1856)) ([5875144](https://github.com/koobiq/angular-components/commit/5875144d19aa6a52ed45d9b87c683e29d7b4c37d))
 * feature  **core:** type the locale layer (#DS-3897) ([#1899](https://github.com/koobiq/angular-components/issues/1899)) ([9d5b990](https://github.com/koobiq/angular-components/commit/9d5b99010ecf6850c39e7a45bf140be64812cc06))
 * feature  **dl:** add `kbqDlOptionsProvider`, standalone `KbqDl`/`KbqDt`/`KbqDd` names (#DS-5364) ([#2210](https://github.com/koobiq/angular-components/issues/2210)) ([39e4fc6](https://github.com/koobiq/angular-components/commit/39e4fc6ed3e681361930d5ce0588492dd42a92db))
 * feature  **dl:** column resizing (#DS-4609) ([#1895](https://github.com/koobiq/angular-components/issues/1895)) ([f423961](https://github.com/koobiq/angular-components/commit/f42396102aa0f284a393be3ba533fc6a6dacee21))
 * feature  **dropdown:** add `kbqDropdownItemCaption` and `kbqDropdownGroupHeader` directives (#DS-3709) ([#2201](https://github.com/koobiq/angular-components/issues/2201)) ([5328e49](https://github.com/koobiq/angular-components/commit/5328e493ac13e6fc73726363978945fbd46ed555))
 * feature  **file-upload:** removed deprecated outputs (#DS-5229) ([#1953](https://github.com/koobiq/angular-components/issues/1953)) ([07c0bea](https://github.com/koobiq/angular-components/commit/07c0bea4437234137bdc86d20637bb3fa6196850))
 * feature  **filter-bar,time-range:** ru/en text review of the components and localized docs examples (#DS-4306) ([#2128](https://github.com/koobiq/angular-components/issues/2128)) ([1262184](https://github.com/koobiq/angular-components/commit/126218439c6a1721dbaf1db18e53f57823507fe3))
 * feature  **filter-bar,tree-select:** "no options" message in the dropdown of pipes without values (#DS-5581) ([#2113](https://github.com/koobiq/angular-components/issues/2113)) ([effb8f4](https://github.com/koobiq/angular-components/commit/effb8f4d2f442d3e32aaf6f4146bea93e77ef29b))
 * feature  **filter-bar:** open date pipes straight on the custom period without presets (#DS-5592) ([#2192](https://github.com/koobiq/angular-components/issues/2192)) ([bf70945](https://github.com/koobiq/angular-components/commit/bf709452b6915738bf85a68d52f14f60cb5c639c))
 * feature  **link:** add the KbqLink component and move the directive to link/deprecated (#DS-3546) ([#2202](https://github.com/koobiq/angular-components/issues/2202)) ([01f0e4a](https://github.com/koobiq/angular-components/commit/01f0e4ab7376b6529b3a66851bae6ddcfceb7039))
 * feature  **list,tree,core:** allow changing multiple after initialization (#DS-4854) ([#1949](https://github.com/koobiq/angular-components/issues/1949)) ([cbd09b2](https://github.com/koobiq/angular-components/commit/cbd09b2484059269d05d46a36ff6c181ab5d260f))
 * feature  **loader-overlay:** add surface variants (#DS-5357) ([#2002](https://github.com/koobiq/angular-components/issues/2002)) ([37f907b](https://github.com/koobiq/angular-components/commit/37f907b336675b330058369b6bbe520c272c941b))
 * feature  **modal:** move the dialog to signal inputs and split kbqOnOk (#DS-5482) ([#2138](https://github.com/koobiq/angular-components/issues/2138)) ([bb91f9c](https://github.com/koobiq/angular-components/commit/bb91f9c27d5706c10e6ad5d80716925590963dc0))
 * feature  **navbar:** rename kbqTooltip to tooltipText, add kbqNavbarItemSuffix, fix tooltips and collapse (#DS-1959) ([#2066](https://github.com/koobiq/angular-components/issues/2066)) ([b53a60c](https://github.com/koobiq/angular-components/commit/b53a60c143375029ae4bc5df1be1ed166274bf04))
 * feature  **schematics:** added ng-add automated set up (#DS-4683) ([#1967](https://github.com/koobiq/angular-components/issues/1967)) ([c3480fa](https://github.com/koobiq/angular-components/commit/c3480fa21ccf6a7046cd4ab532f677fbe9885b95))
 * feature  **scrollbar:** independent scrollbar implimentation (#DS-3176) ([#1798](https://github.com/koobiq/angular-components/issues/1798)) ([3e49f59](https://github.com/koobiq/angular-components/commit/3e49f593bd0cab70748a4cf8a2c4e59e4d45c9a1))
 * feature  **skeleton:** take the shape of any host element and add presets for common components (#DS-4668) ([#2106](https://github.com/koobiq/angular-components/issues/2106)) ([8dc23b7](https://github.com/koobiq/angular-components/commit/8dc23b79d60afe57b2399b0ac69555af0c587fa8))
 * feature  **splitter:** rewrite the component on top of KbqResizer (#DS-292) ([#2035](https://github.com/koobiq/angular-components/issues/2035)) ([45123c3](https://github.com/koobiq/angular-components/commit/45123c3211f7e7e80f97dfb58c78fe49a9569ac0))
 * feature  **tags:** added KbqTagPrefix and KbqTagSuffix directives (#DS-4208) ([#1885](https://github.com/koobiq/angular-components/issues/1885)) ([bb4c2c2](https://github.com/koobiq/angular-components/commit/bb4c2c2f539a9d5cc8119ffbcf43f1e674449941))
 * feature  **tree,tree-select:** type the selection model by the data node (#DS-3827) ([#2189](https://github.com/koobiq/angular-components/issues/2189)) ([d85de9f](https://github.com/koobiq/angular-components/commit/d85de9fa507833bcaa1037008c56cfb13c7dfc25))
 * performance  **scrollbar:** measure on content changes instead of polling every frame (#DS-5562) ([#2085](https://github.com/koobiq/angular-components/issues/2085)) ([d141e56](https://github.com/koobiq/angular-components/commit/d141e56641d204b616029933d29243877a13e589))

#### BREAKING CHANGES

 * angular 21, zoneless change detection, a signal-based api and no @angular/animations (#DS-5708) ([#2136](https://github.com/koobiq/angular-components/issues/2136))
 * remove overlay z-index demotion from dropdown, select and popover (#DS-5288) ([#1788](https://github.com/koobiq/angular-components/issues/1788))
 * **actions-panel:** render the panel inside overlayContainer (#DS-5475) ([#2003](https://github.com/koobiq/angular-components/issues/2003))
 * **app-switcher:** errors following a full review of the component (#DS-5386) ([#1804](https://github.com/koobiq/angular-components/issues/1804))
 * **autocomplete:** errors following a full review of the component (#DS-5482) ([#1985](https://github.com/koobiq/angular-components/issues/1985))
 * **badge:** errors following a full review of the component (#DS-5482) ([#1978](https://github.com/koobiq/angular-components/issues/1978))
 * **breadcrumbs:** errors following a full review of the component (#DS-5531) ([#2063](https://github.com/koobiq/angular-components/issues/2063))
 * **button:** apply the default color to every style (#DS-5374) ([#1813](https://github.com/koobiq/angular-components/issues/1813))
 * **button:** errors following a full review of the component (#DS-5385) ([#1803](https://github.com/koobiq/angular-components/issues/1803))
 * **button-toggle:** errors following a full review of the component (#DS-5391) ([#1825](https://github.com/koobiq/angular-components/issues/1825))
 * **button-toggle:** prevent NG0100 from an unresolved initial group value (#DS-2953) ([#1913](https://github.com/koobiq/angular-components/issues/1913))
 * **checkbox:** errors following a full review of the component (#DS-5482) ([#1984](https://github.com/koobiq/angular-components/issues/1984))
 * **checkbox, radio, toggle:** support `ErrorStateMatcher` and a `kbq-error` slot (#DS-5136) ([#2231](https://github.com/koobiq/angular-components/issues/2231))
 * **clamped-text:** errors following a full review of the component (#DS-5531) ([#2092](https://github.com/koobiq/angular-components/issues/2092))
 * **code-block:** errors following a full review of the component (#DS-5482) ([#1988](https://github.com/koobiq/angular-components/issues/1988))
 * **core:** set localization on a component instance (#DS-5180) ([#2031](https://github.com/koobiq/angular-components/issues/2031))
 * **deps:** resolve all dependabot advisories and add audit checks ([#1823](https://github.com/koobiq/angular-components/issues/1823))
 * **divider:** move the inputs to signals and render separator semantics (#DS-5482) ([#2079](https://github.com/koobiq/angular-components/issues/2079))
 * **dl:** add `kbqDlOptionsProvider`, standalone `KbqDl`/`KbqDt`/`KbqDd` names (#DS-5364) ([#2210](https://github.com/koobiq/angular-components/issues/2210))
 * **dl:** errors following a full review of the component (#DS-5482) ([#1995](https://github.com/koobiq/angular-components/issues/1995))
 * **dropdown:** errors following a full review of the component ([#2016](https://github.com/koobiq/angular-components/issues/2016))
 * **empty-state,file-upload:** errors following a full review of the component ([#2076](https://github.com/koobiq/angular-components/issues/2076))
 * **file-upload:** errors following a full review of the component (#DS-5531) ([#2129](https://github.com/koobiq/angular-components/issues/2129))
 * **file-upload:** removed deprecated outputs (#DS-5229) ([#1953](https://github.com/koobiq/angular-components/issues/1953))
 * **filter-bar:** renaming a filter no longer saves its pending changes (#DS-4903) ([#1914](https://github.com/koobiq/angular-components/issues/1914))
 * **filter-bar,time-range:** ru/en text review of the components and localized docs examples (#DS-4306) ([#2128](https://github.com/koobiq/angular-components/issues/2128))
 * **flag:** errors following a full review of the component (#DS-5531) ([#2089](https://github.com/koobiq/angular-components/issues/2089))
 * **form-field:** errors following a full review of the component (#DS-5392) ([#1826](https://github.com/koobiq/angular-components/issues/1826))
 * **inline-edit:** errors following a full review of the component ([#2024](https://github.com/koobiq/angular-components/issues/2024))
 * **input:** errors following a full review of the component ([#2124](https://github.com/koobiq/angular-components/issues/2124))
 * **link:** add the KbqLink component and move the directive to link/deprecated (#DS-3546) ([#2202](https://github.com/koobiq/angular-components/issues/2202))
 * **link:** errors following a full review of the component (#DS-5482) ([#1983](https://github.com/koobiq/angular-components/issues/1983))
 * **list,tree,core:** allow changing multiple after initialization (#DS-4854) ([#1949](https://github.com/koobiq/angular-components/issues/1949))
 * **loader-overlay:** errors following a full review of the component (#DS-5482) ([#1982](https://github.com/koobiq/angular-components/issues/1982))
 * **markdown:** errors following a full review of the component (#DS-5482) ([#1981](https://github.com/koobiq/angular-components/issues/1981))
 * **modal:** errors following a full review of the component (#DS-5482) ([#2137](https://github.com/koobiq/angular-components/issues/2137))
 * **modal:** move the dialog to signal inputs and split kbqOnOk (#DS-5482) ([#2138](https://github.com/koobiq/angular-components/issues/2138))
 * **navbar:** rename kbqTooltip to tooltipText, add kbqNavbarItemSuffix, fix tooltips and collapse (#DS-1959) ([#2066](https://github.com/koobiq/angular-components/issues/2066))
 * **progress-spinner:** errors following a full review of the component (#DS-5482) ([#1979](https://github.com/koobiq/angular-components/issues/1979))
 * **radio:** errors following a full review of the component (#DS-5531) ([#2093](https://github.com/koobiq/angular-components/issues/2093))
 * **select, tree-select:** cleaner keeps disabled options selected (#DS-5486) ([#2026](https://github.com/koobiq/angular-components/issues/2026))
 * **sidepanel:** errors following a full review of the component ([#2027](https://github.com/koobiq/angular-components/issues/2027))
 * **table:** errors following a full review of the component (#DS-5482) ([#2075](https://github.com/koobiq/angular-components/issues/2075))
 * **tabs:** errors following a full review of the component (#DS-5531) ([#2160](https://github.com/koobiq/angular-components/issues/2160))
 * **tags:** errors following a full review of the component (#DS-5482) ([#1993](https://github.com/koobiq/angular-components/issues/1993))
 * **textarea:** errors following a full review of the component (#DS-5482) ([#1990](https://github.com/koobiq/angular-components/issues/1990))
 * **time-range:** errors following a full review of the component (#DS-5531) ([#2158](https://github.com/koobiq/angular-components/issues/2158))
 * **timepicker:** errors following a full review of the component (#DS-5482) ([#1992](https://github.com/koobiq/angular-components/issues/1992))
 * **timezone:** errors following a full review of the component (#DS-5531) ([#2155](https://github.com/koobiq/angular-components/issues/2155))
 * **toggle,radio:** keep the same height with and without a label (#DS-4293) ([#2033](https://github.com/koobiq/angular-components/issues/2033))
 * **top-bar:** errors following a full review of the component (#DS-5482) ([#2032](https://github.com/koobiq/angular-components/issues/2032))
 * **tree,tree-select:** type the selection model by the data node (#DS-3827) ([#2189](https://github.com/koobiq/angular-components/issues/2189))
 * **username:** errors following a full review of the component (#DS-5531) ([#2090](https://github.com/koobiq/angular-components/issues/2090))

### Documentation

 * bug fix  offer the 20.3.x and 20.4.x lines in the migration guide version picker ([#2246](https://github.com/koobiq/angular-components/issues/2246)) ([19a3f2d](https://github.com/koobiq/angular-components/commit/19a3f2dd28f36f2325d0d4e665fa5b5d3f56b2e6))
 * docs  align the en and ru pages that diverged in sections and examples (#2110) ([undefined](https://github.com/koobiq/angular-components/commit/799e433e35621192086c68ef7c68247e1465353a))
 * docs  **core:** correct and expand the localization guide (#DS-5181) (#2043) ([undefined](https://github.com/koobiq/angular-components/commit/b90c329efe5b52e8b2ea708a58af53190e662355))
 * docs  expand the agent context file with commands, CI gates and architecture (#2004) ([undefined](https://github.com/koobiq/angular-components/commit/719f50b3d3422362e5651197511e95bc6a04f267))
 * docs  fit the agent best practices to this repo and drop outdated rules (#2108) ([undefined](https://github.com/koobiq/angular-components/commit/80725a6771749c5c8f784faa6aff42a017e17332))
 * docs  reference @koobiq/icons llms.txt / llms-full.txt (#2025) ([undefined](https://github.com/koobiq/angular-components/commit/cd9e0f4919b22e8f47436bd71166b8413ad39195))
 * docs  **sidepanel:** resolve NG0955 duplicated keys in examples and dev apps (#2011) ([undefined](https://github.com/koobiq/angular-components/commit/ad28b80a4eda58cdbd2d73ec13d95b18dd3db4b2))
 * docs  **skeleton:** rewrite the overview article around loading content (#DS-5715) (#2139) ([undefined](https://github.com/koobiq/angular-components/commit/ff1b3233a860c72e9afb1c0053a9941336572dfe))
 * feature  compile documentation pages from MDX and prerender them with live examples (#DS-5014) ([#2046](https://github.com/koobiq/angular-components/issues/2046)) ([4087f90](https://github.com/koobiq/angular-components/commit/4087f901e57c1140c039db28b2d3206bb6f821ff))
 * feature  compile the API tab into pages, with signatures as the source declares them and a docs ratchet (#DS-3068) ([#2094](https://github.com/koobiq/angular-components/issues/2094)) ([c65287e](https://github.com/koobiq/angular-components/commit/c65287e7e8278c28d23fb6764cab431906466dde))
 * feature  interactive migration guide filtered by version range (#DS-5169) ([#2048](https://github.com/koobiq/angular-components/issues/2048)) ([d3b4a62](https://github.com/koobiq/angular-components/commit/d3b4a6233ee3f5bccdffb4761d6d60cbc71ea9ed))
 * feature  mark the search records with data-docsearch attributes and drop Ask AI (#DS-3455) ([#2214](https://github.com/koobiq/angular-components/issues/2214)) ([0a18181](https://github.com/koobiq/angular-components/commit/0a18181a238a0a7409cf279a17471531fe74a246))
 * feature  move the icons page into the main section (#DS-5494) ([#2196](https://github.com/koobiq/angular-components/issues/2196)) ([674a511](https://github.com/koobiq/angular-components/commit/674a5117e568b6c209041ed3493da57340e70af5))
 * feature  open a live example on its own page (#DS-4873) ([#2067](https://github.com/koobiq/angular-components/issues/2067)) ([8eb96c6](https://github.com/koobiq/angular-components/commit/8eb96c6e286bc77bcfa521f099359ddddce59d6b))
 * feature  rewrite theming guide, simplified docs styles (#DS-2304) ([#1896](https://github.com/koobiq/angular-components/issues/1896)) ([f203316](https://github.com/koobiq/angular-components/commit/f203316eb8d07b4cd93a5343c9fb5278a7b3c716))
 * feature  serve every page as Markdown for AI agents and index it in llms.txt (#DS-4900) ([#2112](https://github.com/koobiq/angular-components/issues/2112)) ([8c0e042](https://github.com/koobiq/angular-components/commit/8c0e042f56280a0954329e9aafe3bd90a571bf9c))

## 20.4.2 (2026-10-23)

### Koobiq

 * bug fix  **toast:** stop closing other overlays when the toast stack reflows (#DS-5407) ([#2211](https://github.com/koobiq/angular-components/issues/2211)) ([67d3977](https://github.com/koobiq/angular-components/commit/67d3977a9762515ffb87f07e7e0ed231199de725))

### Documentation

 * feature  keep the open page when switching the docs version (#DS-5492) ([#2193](https://github.com/koobiq/angular-components/issues/2193)) ([a83ee2a](https://github.com/koobiq/angular-components/commit/a83ee2ac747d2b4d7e91dbf00cf7bbcfddde4047))

## 20.3.4 (2026-10-23)

### Koobiq

 * bug fix  **toast:** stop closing other overlays when the toast stack reflows (#DS-5407) ([#2211](https://github.com/koobiq/angular-components/issues/2211)) ([3be5d93](https://github.com/koobiq/angular-components/commit/3be5d93a685d693b671f8fda420fc1b89f11ea5e))

## 20.4.1 (2026-10-14)

### Cli

 * bug fix  generate the docs metadata after the version bump (#DS-5697) ([#2152](https://github.com/koobiq/angular-components/issues/2152)) ([e488fdb](https://github.com/koobiq/angular-components/commit/e488fdbe26e9191aa6d9b50c59f4907eb8d10c6e))

### Koobiq

 * bug fix  **app-switcher:** open other-site flyouts with their apps and mute a tooltip on the trigger while open (#DS-5722) ([#2146](https://github.com/koobiq/angular-components/issues/2146)) ([1d65816](https://github.com/koobiq/angular-components/commit/1d658161afcb0a9e83153ad080a8ae6665204e98))
 * bug fix  **navbar:** default cursor on a disabled brand (#DS-5471) ([#2141](https://github.com/koobiq/angular-components/issues/2141)) ([8998519](https://github.com/koobiq/angular-components/commit/899851907df2306e8a9d593aa8eef12f994dc6bc))
 * bug fix  **notification-center:** keep the title wrapping when a notification is read (#DS-5527) ([#2144](https://github.com/koobiq/angular-components/issues/2144)) ([cd93f09](https://github.com/koobiq/angular-components/commit/cd93f09dbb5895f81ad79ca0a44eecbd6c70ccc4))
 * bug fix  **popover:** memory leaks in scroll subscription and pop-up visibility stream (#DS-5735) ([#2162](https://github.com/koobiq/angular-components/issues/2162)) ([613d76f](https://github.com/koobiq/angular-components/commit/613d76f9518451fdc29c21a60faced99c6cfbc2f))
 * bug fix  **select, tree-select:** multiline trigger keeps its height on the first tag (#DS-5734) ([#2161](https://github.com/koobiq/angular-components/issues/2161)) ([9e470f4](https://github.com/koobiq/angular-components/commit/9e470f48a71c453715cec03d23c85f3ef93f73ae))
 * bug fix  **select:** update the arrow and tag colour when the error state changes outside the select (#DS-5719) ([#2157](https://github.com/koobiq/angular-components/issues/2157)) ([5e6215c](https://github.com/koobiq/angular-components/commit/5e6215c8d9cd40c84a1403d53d10f967f325ac73))
 * bug fix  **tooltip, select, timezone, core:** stop overwriting kbqTooltipDisabled with the derived state (#DS-5550) ([#2151](https://github.com/koobiq/angular-components/issues/2151)) ([e58f059](https://github.com/koobiq/angular-components/commit/e58f0597f4243c761eaacd1f9086ca28725e2594))

### Documentation

 * bug fix  global validation message example (#DS-5675) ([#2132](https://github.com/koobiq/angular-components/issues/2132)) ([04e67c7](https://github.com/koobiq/angular-components/commit/04e67c76e117927468c9243f05845ca9c20c22a5))

## 20.3.3 (2026-10-14)

### Cli

 * bug fix  generate the docs metadata after the version bump (#DS-5697) ([#2152](https://github.com/koobiq/angular-components/issues/2152)) ([0b67407](https://github.com/koobiq/angular-components/commit/0b6740728e9ecc06dd9999d72f61a0d2108b084d))

### Koobiq

 * bug fix  **app-switcher:** open other-site flyouts with their apps and mute a tooltip on the trigger while open (#DS-5722) ([#2146](https://github.com/koobiq/angular-components/issues/2146)) ([45fce45](https://github.com/koobiq/angular-components/commit/45fce4556874c2ba6a0d8e1820a5786d5dd4569f))
 * bug fix  **navbar:** default cursor on a disabled brand (#DS-5471) ([#2141](https://github.com/koobiq/angular-components/issues/2141)) ([556ab08](https://github.com/koobiq/angular-components/commit/556ab08759fc20d50e5f295828eac752f5e814a3))
 * bug fix  **notification-center:** keep the title wrapping when a notification is read (#DS-5527) ([#2144](https://github.com/koobiq/angular-components/issues/2144)) ([16b7160](https://github.com/koobiq/angular-components/commit/16b7160cf19008b66fa9db9d0c4b99c015b1f90b))
 * bug fix  **popover:** memory leaks in scroll subscription and pop-up visibility stream (#DS-5735) ([#2162](https://github.com/koobiq/angular-components/issues/2162)) ([30966d0](https://github.com/koobiq/angular-components/commit/30966d0af5d92393ed6b3fc61374b1004d031806))
 * bug fix  **select, tree-select:** multiline trigger keeps its height on the first tag (#DS-5734) ([#2161](https://github.com/koobiq/angular-components/issues/2161)) ([9937584](https://github.com/koobiq/angular-components/commit/99375846cfa4297c860a90ba0e25ef05f9cac703))
 * bug fix  **select:** update the arrow and tag colour when the error state changes outside the select (#DS-5719) ([#2157](https://github.com/koobiq/angular-components/issues/2157)) ([8096699](https://github.com/koobiq/angular-components/commit/80966998ba082c1f827f414b9c50fc066b7526bc))

# 20.4.0 (2026-09-30)

### Koobiq

 * bug fix  **tabs:** align overflow on scale (#DS-5520) ([#2014](https://github.com/koobiq/angular-components/issues/2014)) ([4da529e](https://github.com/koobiq/angular-components/commit/4da529e4de4947dd59a29f21af03852ab030dfed))
 * feature  **core:** add error state matcher for cross field validation (#DS-401) ([#2047](https://github.com/koobiq/angular-components/issues/2047)) ([4ca4f52](https://github.com/koobiq/angular-components/commit/4ca4f5230110e85f774f8d66b662ab154f307e2c))
 * feature  **filter-bar:** captions and wrapping for select pipe options (#DS-4952) ([#2021](https://github.com/koobiq/angular-components/issues/2021)) ([cdf4f8f](https://github.com/koobiq/angular-components/commit/cdf4f8f1998f4d05d9535da1cc4cb6550a5393fc))
 * feature  **inline-edit:** async save with progress and server error states (#DS-4384) ([#2068](https://github.com/koobiq/angular-components/issues/2068)) ([689daba](https://github.com/koobiq/angular-components/commit/689daba997fb02edd9f7247118718c1aee32eae9))
 * feature  **list:** "select all" row in kbq-list-selection (#DS-4036) ([#2006](https://github.com/koobiq/angular-components/issues/2006)) ([4c6cfd8](https://github.com/koobiq/angular-components/commit/4c6cfd8680e7b31d64a071588c790c21ce54803b))
 * feature  **tabs:** scroll in paginated tabs (#DS-4259) ([#1976](https://github.com/koobiq/angular-components/issues/1976)) ([c11d092](https://github.com/koobiq/angular-components/commit/c11d09295c0d7df5b415bb0d6154855aa2f844e6))

### Documentation

 * docs  **ag-grid:** add an example of overflow items in cells (#DS-4572) (#2087) ([undefined](https://github.com/koobiq/angular-components/commit/bcfb751a675344b7c4a6c8c04675aa3d5b158549))
 * docs  **filter-bar:** localize the data of the examples (#2020) ([undefined](https://github.com/koobiq/angular-components/commit/4824e45a7f98cf1eb3094bde41bbed255d1ee1c5))
 * docs  **list:** shorten select all description (#DS-4036) (#2030) ([undefined](https://github.com/koobiq/angular-components/commit/28ab1334e2b02d5f7ebca3f078a865f13df79f50))

## 20.3.2 (2026-09-30)

### Koobiq

 * bug fix  **accordion:** content height inside kbq-content-panel (#DS-5625) ([#2098](https://github.com/koobiq/angular-components/issues/2098)) ([0e0b5fe](https://github.com/koobiq/angular-components/commit/0e0b5fe32faff3408e9856845f6de7e03a47fc24))
 * bug fix  **accordion:** initial [expanded]="true" collapsed on init (#DS-5624) ([#2084](https://github.com/koobiq/angular-components/issues/2084)) ([b0b9678](https://github.com/koobiq/angular-components/commit/b0b9678e69bd76b6723e3c875bfa8f4995303fe4))
 * bug fix  **alert:** errors following a full review of the component ([#2015](https://github.com/koobiq/angular-components/issues/2015)) ([e161ca7](https://github.com/koobiq/angular-components/commit/e161ca77499214eaab2d777055676533183529da))
 * bug fix  **breadcrumbs:** never submit a surrounding form (#DS-5597) ([#2081](https://github.com/koobiq/angular-components/issues/2081)) ([81d10b9](https://github.com/koobiq/angular-components/commit/81d10b972fc280da94cf1b8621271a8050e6ba1d))
 * bug fix  **button-toggle:** extend the item hover zone over the group's gap and padding (#DS-4164) ([#1892](https://github.com/koobiq/angular-components/issues/1892)) ([475288d](https://github.com/koobiq/angular-components/commit/475288dc18b7e7c4c0ab95b93f1f6145ddb6f9a7))
 * bug fix  **components, schematics:** bugs uncovered by the test-suite audit, and a suite that can fail again (#DS-5633) ([#2082](https://github.com/koobiq/angular-components/issues/2082)) ([ff60493](https://github.com/koobiq/angular-components/commit/ff60493327d8342e624bd6e1fb795334491e84a3))
 * bug fix  **e2e:** eliminate flaky screenshot tests (#DS-5461) ([#1972](https://github.com/koobiq/angular-components/issues/1972)) ([ad4667f](https://github.com/koobiq/angular-components/commit/ad4667f39430709d407e71ed966bb0bf544afa7e))
 * bug fix  **file-upload,ellipsis-center:** proper file item overflow (#DS-5271) ([#2007](https://github.com/koobiq/angular-components/issues/2007)) ([5ef064f](https://github.com/koobiq/angular-components/commit/5ef064f5f83f4c4f13e33022d149a76cf1fa902e))
 * bug fix  **filter-bar:** keep a short pipe name from collapsing, cap the whole pipe at its max-width token (#DS-5588) ([#2073](https://github.com/koobiq/angular-components/issues/2073)) ([1f70294](https://github.com/koobiq/angular-components/commit/1f702945ef00c716ba61a7ed20e3dc1404a7c6aa))
 * bug fix  **filter-bar:** keep both halves of a pipe on the same style (#DS-5587) ([#2074](https://github.com/koobiq/angular-components/issues/2074)) ([be3d9a6](https://github.com/koobiq/angular-components/commit/be3d9a6de8585b8ba4dbeeac1eacde7b4ba6338b))
 * bug fix  **filter-bar:** stale open request reopens a pipe after the filter is recreated (#DS-5517) ([#2017](https://github.com/koobiq/angular-components/issues/2017)) ([59c2c73](https://github.com/koobiq/angular-components/commit/59c2c736ad63562816696dc9f71fc9d4b63b2b23))
 * bug fix  **link:** wrap a trailing icon together with the last word (#DS-5532) ([#2096](https://github.com/koobiq/angular-components/issues/2096)) ([cd49862](https://github.com/koobiq/angular-components/commit/cd49862c8517159ef17512b6347d439b0d26ca6f))
 * bug fix  **markdown, scrollbar:** customize the native scrollbars of the markdown content (#DS-4089) ([#2051](https://github.com/koobiq/angular-components/issues/2051)) ([f998bae](https://github.com/koobiq/angular-components/commit/f998bae14959a65ad9f12c46f6827541529f0e64))
 * bug fix  **modal:** add modal caption as directive (#DS-5519) ([#2008](https://github.com/koobiq/angular-components/issues/2008)) ([21d9ee7](https://github.com/koobiq/angular-components/commit/21d9ee775170de619263f2e9f7952791dd23dad4))
 * bug fix  **modal:** do not close on a right click outside the window (#DS-5566) ([#2088](https://github.com/koobiq/angular-components/issues/2088)) ([a36d3de](https://github.com/koobiq/angular-components/commit/a36d3de47508449d57f9028d47eec8c926cbc8cb))
 * bug fix  prerender every documentation example under SSR (#DS-5467) ([#2009](https://github.com/koobiq/angular-components/issues/2009)) ([f05bf59](https://github.com/koobiq/angular-components/commit/f05bf5947ae92b0d5d7bbffe92e669c24b92d8e7))
 * bug fix  **select:** footer action as a drop-down menu row (#DS-2761) ([#2010](https://github.com/koobiq/angular-components/issues/2010)) ([550f821](https://github.com/koobiq/angular-components/commit/550f8211f4d6c2e3ac3eef8aa6740913effe7a05))
 * bug fix  **sidepanel:** closeAll() leaving stacked panels open (#DS-5632) ([#2101](https://github.com/koobiq/angular-components/issues/2101)) ([48ee7a3](https://github.com/koobiq/angular-components/commit/48ee7a34a8f7703486f1b9e6bc3b62f4b76e2dfe))
 * bug fix  **time-range:** validate range borders and bound the swap (#DS-4642) ([#2028](https://github.com/koobiq/angular-components/issues/2028)) ([d197679](https://github.com/koobiq/angular-components/commit/d1976792b5081dc178a3fd6845c56a4d031a9c59))
 * bug fix  **typography:** add the kbq-mono-normal-medium and kbq-mono-codeblock classes ([#2102](https://github.com/koobiq/angular-components/issues/2102)) ([f1d4ea9](https://github.com/koobiq/angular-components/commit/f1d4ea9e395b9a4e0144e8ee1c13317d6a8eb460))
 * bug fix  **typography:** load JetBrains Mono 600 used by the mono-normal-medium level ([#2104](https://github.com/koobiq/angular-components/issues/2104)) ([c216b93](https://github.com/koobiq/angular-components/commit/c216b93fa7e47bd418bd59a17b01ab3f6e9c70b0))

### Documentation

 * bug fix  keep welcome previews proportional on mobile (#DS-5593) ([#2097](https://github.com/koobiq/angular-components/issues/2097)) ([03316eb](https://github.com/koobiq/angular-components/commit/03316ebb5d4d983ca415c1d468a69b9ec46e3120))

## 20.3.1 (2026-09-15)

### Koobiq

 * bug fix  prepare the Angular 22 breakages and the review follow-ups (#DS-5555) ([#2044](https://github.com/koobiq/angular-components/issues/2044)) ([45d170f](https://github.com/koobiq/angular-components/commit/45d170fc789d7184d603e9adecb91a5eeb2a5fcf))

# 20.3.0 (2026-09-07)

### Components

 * bug fix  scroll strategy tokens throw NullInjectorError outside their NgModule (#DS-3522) ([#1888](https://github.com/koobiq/angular-components/issues/1888)) ([ec1f68f](https://github.com/koobiq/angular-components/commit/ec1f68f09d133914cfb17b13cbb090e480168657))

### Cli

 * feature  add dist tag policy resolution on publish (#DS-4781) ([#1964](https://github.com/koobiq/angular-components/issues/1964)) ([d370ebb](https://github.com/koobiq/angular-components/commit/d370ebbb636e40ad8c6b049950dd52a8785e9003))
 * feature  expose @koobiq/cli release helpers (#DS-5212) ([#1958](https://github.com/koobiq/angular-components/issues/1958)) ([908548f](https://github.com/koobiq/angular-components/commit/908548fd442633ed4ff5082a66f21f3e168bb5d3))

### Koobiq

 * bug fix  **accordion:** allow interactive elements in header and content (#DS-4614) ([#1842](https://github.com/koobiq/angular-components/issues/1842)) ([90aa3e3](https://github.com/koobiq/angular-components/commit/90aa3e3af12afe2409a75d7217880d96efe4f8b2))
 * bug fix  **datepicker,timepicker:** keep the edited part of the value in view (#DS-3069) ([#1956](https://github.com/koobiq/angular-components/issues/1956)) ([0c1ae1a](https://github.com/koobiq/angular-components/commit/0c1ae1ad7ebeb4eabc3a3db31ff40340245ea740))
 * bug fix  **datepicker:** min/max validation for keyboard input (#DS-3055) ([#1955](https://github.com/koobiq/angular-components/issues/1955)) ([90aae39](https://github.com/koobiq/angular-components/commit/90aae391365791904c28b80578d66546d8bc1f5d))
 * bug fix  **dl:** wrap text (#DS-3323) ([#1951](https://github.com/koobiq/angular-components/issues/1951)) ([934d4f6](https://github.com/koobiq/angular-components/commit/934d4f6383a8cce45ba05955454a30cb625b370c))
 * bug fix  **dropdown,autocomplete,filter-bar:** remove overlay hosts from layout (#DS-4886) ([#1806](https://github.com/koobiq/angular-components/issues/1806)) ([f335067](https://github.com/koobiq/angular-components/commit/f335067273978eca8f61b3f698bed4411c34e973))
 * bug fix  **dropdown:** search and keyboard navigation (#DS-5122) ([#1974](https://github.com/koobiq/angular-components/issues/1974)) ([ef03eff](https://github.com/koobiq/angular-components/commit/ef03effef3d380b2c6ce9a977fc201ae293428be))
 * bug fix  **e2e:** drop the route for a host this line does not have ([333b60e](https://github.com/koobiq/angular-components/commit/333b60e7e9241409b775b241b840837876116ffe))
 * bug fix  **filter-bar:** restore keyboard-only focus ring using actual input modality (#DS-5345) ([#1809](https://github.com/koobiq/angular-components/issues/1809)) ([a78aa9b](https://github.com/koobiq/angular-components/commit/a78aa9b5f53f4afde72bd4de841f7150ebb8d7a5))
 * bug fix  **form-field:** sync heights inside fieldset (#DS-5370) ([#1841](https://github.com/koobiq/angular-components/issues/1841)) ([f82be20](https://github.com/koobiq/angular-components/commit/f82be203359cd003ba1ac0665a30a2d7cf6e0c80))
 * bug fix  **icon:** set error state properly on autoColor (#DS-3680) ([#1794](https://github.com/koobiq/angular-components/issues/1794)) ([8214655](https://github.com/koobiq/angular-components/commit/82146555504174ba8473c29aeca1d166ffd8adfa))
 * bug fix  **inline-edit:** show tooltip when out of viewport correctly (#DS-5420) ([#1932](https://github.com/koobiq/angular-components/issues/1932)) ([fcf50dc](https://github.com/koobiq/angular-components/commit/fcf50dc0ace5120a37b53fbfb9f3451bc484dffb))
 * bug fix  **list,select:** disabled and selected (#DS-5375) ([#1855](https://github.com/koobiq/angular-components/issues/1855)) ([1dfecf1](https://github.com/koobiq/angular-components/commit/1dfecf18d6ec72eb37b9e36bb9a07e13aba0e5de))
 * bug fix  **list:** errors following a full review of the component (#DS-5402) ([#1916](https://github.com/koobiq/angular-components/issues/1916)) ([5364e33](https://github.com/koobiq/angular-components/commit/5364e3328b6119fe3abc413531e613f4dceeee53))
 * bug fix  **list:** selection matching for non-primitive model values (#DS-3031) ([#1948](https://github.com/koobiq/angular-components/issues/1948)) ([aefa326](https://github.com/koobiq/angular-components/commit/aefa326463b6519b6a6adf849a127d1ba755b57e))
 * bug fix  **modal:** add shadow on overflow (#DS-4818) ([#1802](https://github.com/koobiq/angular-components/issues/1802)) ([e9c7f42](https://github.com/koobiq/angular-components/commit/e9c7f4240065cda4c3a85ea06518dbcfdf5e8db7))
 * bug fix  **modal:** set proper border-radius (#DS-4846) ([#1790](https://github.com/koobiq/angular-components/issues/1790)) ([a9f48b8](https://github.com/koobiq/angular-components/commit/a9f48b8a94080fbf395baba3b4329fd454e2e12d))
 * bug fix  **navbar,select,tree-select,resizer:** measure element size in one box model (#DS-4022) ([#1880](https://github.com/koobiq/angular-components/issues/1880)) ([81ed79b](https://github.com/koobiq/angular-components/commit/81ed79bc60a18598ec07f53a4b92039b6982a17f))
 * bug fix  **option,list,tree:** show action button only on hover and keyboard focus (#DS-5335) ([#1808](https://github.com/koobiq/angular-components/issues/1808)) ([9bddf80](https://github.com/koobiq/angular-components/commit/9bddf80d7a5cf88be9f2621770ad42b8fbbc2bab))
 * bug fix  **schematics:** repair the package after the cherry-pick ([56656c9](https://github.com/koobiq/angular-components/commit/56656c982d84c25d3089fd25e2a509366503d4f2))
 * bug fix  **security:** repair the regular expressions and path handling found by code scanning (#DS-5215) ([#1881](https://github.com/koobiq/angular-components/issues/1881)) ([7726ed2](https://github.com/koobiq/angular-components/commit/7726ed21254fa067d43d0bc20d73bc9c8556e388))
 * bug fix  **select,tree-select,autocomplete:** panel scrolling in Safari (#DS-3299) ([#1973](https://github.com/koobiq/angular-components/issues/1973)) ([994885f](https://github.com/koobiq/angular-components/commit/994885fb72ee74529555a3d04729ba9d52b8b413))
 * bug fix  **select,tree-select:** stop propagation on Esc when panel opened (#DS-3739) ([#1786](https://github.com/koobiq/angular-components/issues/1786)) ([50de30d](https://github.com/koobiq/angular-components/commit/50de30d103ca09f93bed0ca04be6debb694ec636))
 * bug fix  **select:** keep the active option when options are appended ([#1847](https://github.com/koobiq/angular-components/issues/1847)) ([0847f27](https://github.com/koobiq/angular-components/commit/0847f274ef2a2c49c82f7831d7f95dab954d4341))
 * bug fix  **select:** keep the selected value when options are filtered under virtual scroll (#DS-4698) ([#1884](https://github.com/koobiq/angular-components/issues/1884)) ([d79c1e3](https://github.com/koobiq/angular-components/commit/d79c1e3de210de02ae0e06eaa32768b43a2d65af))
 * bug fix  **select:** panel positioning for tall multiline triggers (#DS-5438) ([#1935](https://github.com/koobiq/angular-components/issues/1935)) ([0f2dc3e](https://github.com/koobiq/angular-components/commit/0f2dc3eaaef8535e8dea292c1ba28993bced6c1b))
 * bug fix  **select:** use kbqHighlightBackground for search highlighting in dropdowns (#DS-5293) ([#1774](https://github.com/koobiq/angular-components/issues/1774)) ([e74425c](https://github.com/koobiq/angular-components/commit/e74425cd59bce0c9ebd6e383fe5da313528646a7))
 * bug fix  **tags:** move validation to kbq-tag-list (#DS-2943) ([#1977](https://github.com/koobiq/angular-components/issues/1977)) ([e6c0786](https://github.com/koobiq/angular-components/commit/e6c0786d7ff43119c742eba9c9e210b0badf5026))
 * bug fix  **tags:** unfocus input on TAB keypress (#DS-5399) ([#1844](https://github.com/koobiq/angular-components/issues/1844)) ([d94ba69](https://github.com/koobiq/angular-components/commit/d94ba69f5b6186efac5d84f232507cd905eec429))
 * bug fix  **timepicker:** prevent extra digits when editing incomplete time (#DS-3985) ([#1854](https://github.com/koobiq/angular-components/issues/1854)) ([d52df47](https://github.com/koobiq/angular-components/commit/d52df47a98713585b2e198f23b7882f0e453965c))
 * bug fix  **toast:** keep other overlays open when a toast appears (#DS-5407) ([#1909](https://github.com/koobiq/angular-components/issues/1909)) ([73c7ecf](https://github.com/koobiq/angular-components/commit/73c7ecfc72c5eacd39955b70594ca408521bf0db))
 * bug fix  **tooltip,popover,dropdown:** hide the tooltip while a pop-up on the same element is open (#DS-2667) ([#1805](https://github.com/koobiq/angular-components/issues/1805)) ([369235d](https://github.com/koobiq/angular-components/commit/369235d61c16f42df08eb8b2a07f4e508d04c676))
 * bug fix  **tree:** assert title overflow through the public getter ([fdf85c4](https://github.com/koobiq/angular-components/commit/fdf85c4e7da1f68104f108552e50a0aa109ee844))
 * bug fix  **tree:** prevent tooltip for non-truncated option text (#DS-4931) ([#1910](https://github.com/koobiq/angular-components/issues/1910)) ([34fd75f](https://github.com/koobiq/angular-components/commit/34fd75f963a1110416cdf5e44c09c65b84e867da))
 * feature  **actions-panel:** added `beforeClosed`/`beforeOpened` emitters (#DS-5312) ([#1777](https://github.com/koobiq/angular-components/issues/1777)) ([6b22e01](https://github.com/koobiq/angular-components/commit/6b22e01ebae27cdcc0915badcab4a75dffb1de69))
 * feature  add pressed state to option/tree/dropdown items (#DS-3482) ([#1779](https://github.com/koobiq/angular-components/issues/1779)) ([3b3e3c5](https://github.com/koobiq/angular-components/commit/3b3e3c553f59202378ed8c58cda15bdd21284168))
 * feature  add reposition and close scroll strategy (#DS-1920) ([#1781](https://github.com/koobiq/angular-components/issues/1781)) ([03fbb70](https://github.com/koobiq/angular-components/commit/03fbb70cbbc2225b3f453f80a7ebfcfd1076399a))
 * feature  add smart search (#DS-3732) ([#1933](https://github.com/koobiq/angular-components/issues/1933)) ([9c204cd](https://github.com/koobiq/angular-components/commit/9c204cd06359ea6f2759e7e8c4937f9480edda68))
 * feature  added docs section in changelog (#DS-3365) ([#1934](https://github.com/koobiq/angular-components/issues/1934)) ([61d854d](https://github.com/koobiq/angular-components/commit/61d854de7cd6f8ab8feabad95ed7fc4a1b9003ee))
 * feature  **app-switcher:** add keyboard navigation (#DS-4246) ([#1770](https://github.com/koobiq/angular-components/issues/1770)) ([d6765be](https://github.com/koobiq/angular-components/commit/d6765be97be27e15011c3e4bf4bbe13e6607eae3))
 * feature  **code-block:** added alwaysShowActionbar attribute (#DS-4721) ([#1891](https://github.com/koobiq/angular-components/issues/1891)) ([01999e7](https://github.com/koobiq/angular-components/commit/01999e71a19e0c4133d6fd44cb6188b71a440e77))
 * feature  **core:** add duration date pipes (#DS-4652) ([#1843](https://github.com/koobiq/angular-components/issues/1843)) ([5ae4ca7](https://github.com/koobiq/angular-components/commit/5ae4ca74da988bd1fdd8e68cea51f86800c054b1))
 * feature  **core:** extract shared KbqCheckable primitive (#DS-3498) ([#1883](https://github.com/koobiq/angular-components/issues/1883)) ([2239530](https://github.com/koobiq/angular-components/commit/22395307cd8070a0859062dcc1d00ad3e9ce9b27))
 * feature  **core:** time zone for date formatting (#DS-3248) ([#1936](https://github.com/koobiq/angular-components/issues/1936)) ([08e0328](https://github.com/koobiq/angular-components/commit/08e0328673b4d0b7fd5e0a6029358a30217a954e))
 * feature  **dl:** added align inputs (#DS-2448) ([#1837](https://github.com/koobiq/angular-components/issues/1837)) ([6785e42](https://github.com/koobiq/angular-components/commit/6785e42f36da0fe9f7235ccefc2570787f56e7ba))
 * feature  **dropdown:** added KbqDropdownFooter directive (#DS-3699) ([#1780](https://github.com/koobiq/angular-components/issues/1780)) ([4c0f5d4](https://github.com/koobiq/angular-components/commit/4c0f5d407c23a2b54c4ce7f37de6931e8152c6fa))
 * feature  **dropdown:** added safe triangle for submenu (#DS-2446) ([#1906](https://github.com/koobiq/angular-components/issues/1906)) ([875f0f8](https://github.com/koobiq/angular-components/commit/875f0f8cbadb338812ead1dcbb1f623e8b762d8d))
 * feature  **dropdown:** added secondary action (#DS-3869) ([#1952](https://github.com/koobiq/angular-components/issues/1952)) ([db864d3](https://github.com/koobiq/angular-components/commit/db864d32dfe27091d7adfa0fd4c1b58083fac794))
 * feature  **file-upload:** duplicate handling and file select strategy (#DS-4617) ([#1898](https://github.com/koobiq/angular-components/issues/1898)) ([e8757ad](https://github.com/koobiq/angular-components/commit/e8757ade46a16bfa85a1fae233ce5b676e15334f))
 * feature  **filter-bar:** add date and time limits to date and datetime pipes (#DS-5315) ([#1775](https://github.com/koobiq/angular-components/issues/1775)) ([3b0ceb1](https://github.com/koobiq/angular-components/commit/3b0ceb160e99bdd7d03843519aa54776abf57c0f))
 * feature  **filter-bar:** support locked values for multiselect and multi-tree-select pipes (#DS-4827) ([#1789](https://github.com/koobiq/angular-components/issues/1789)) ([3d1d258](https://github.com/koobiq/angular-components/commit/3d1d258c815056f504fb185adc9f7395dcf0c326))
 * feature  **form-field:** browser autofill tints the field instead of overriding its state (#DS-4096) ([#1908](https://github.com/koobiq/angular-components/issues/1908)) ([2c7ff76](https://github.com/koobiq/angular-components/commit/2c7ff760dbd4cb834b6a0be5631f58dc2a5c1576))
 * feature  **form-field:** independent addons (#DS-3883) ([#1828](https://github.com/koobiq/angular-components/issues/1828)) ([9a1b05f](https://github.com/koobiq/angular-components/commit/9a1b05ff8c98d4b87c8cf280562ab59efb7aeba2))
 * feature  **inline-edit:** only overlay for single select (#DS-4870) ([#1840](https://github.com/koobiq/angular-components/issues/1840)) ([ab075ed](https://github.com/koobiq/angular-components/commit/ab075ed488bdf0601c00b5510f1158c534175767))
 * feature  **list:** drag and drop reordering (#DS-4454) ([#1911](https://github.com/koobiq/angular-components/issues/1911)) ([e99bf60](https://github.com/koobiq/angular-components/commit/e99bf60dd462fb86a9a6f0dcaca9f7708e4a5b20))
 * feature  prerender documentation examples in CI (#DS-5064) ([#1937](https://github.com/koobiq/angular-components/issues/1937)) ([cfb2d12](https://github.com/koobiq/angular-components/commit/cfb2d12a48446b1dc563f54c1c7324fc51919511))
 * feature  **select,tree-select,filter-bar:** add panelMaxHeight for the dropdown list (#DS-5347) ([#1812](https://github.com/koobiq/angular-components/issues/1812)) ([13a2033](https://github.com/koobiq/angular-components/commit/13a2033316043b4ce7d041cbc4cc94c755ec8cab))
 * feature  **select,tree-select:** master checkbox "select all" (#DS-3969) ([#1879](https://github.com/koobiq/angular-components/issues/1879)) ([a16a34f](https://github.com/koobiq/angular-components/commit/a16a34f75306b317a6a739cb8c49ef7a054543a1))
 * feature  **table:** added stickyHeader (#DS-4911) ([#1921](https://github.com/koobiq/angular-components/issues/1921)) ([f256e07](https://github.com/koobiq/angular-components/commit/f256e07718eefb2adc4e44ddaa0052a199933f32))
 * feature  **tags:** add paste/input tag separators (#DS-4712) ([#1894](https://github.com/koobiq/angular-components/issues/1894)) ([15c2802](https://github.com/koobiq/angular-components/commit/15c2802e60b406f857e379ea7f88f42ae7f8769e))
 * feature  **tags:** range selection (#DS-4264) ([#1876](https://github.com/koobiq/angular-components/issues/1876)) ([abd5792](https://github.com/koobiq/angular-components/commit/abd5792f32026411e974b03b29f7b07752b2fc7e))
 * feature  **tree:** move focus to the parent node on repeated arrow left (#DS-4750) ([#1852](https://github.com/koobiq/angular-components/issues/1852)) ([cea7df7](https://github.com/koobiq/angular-components/commit/cea7df79dacb5a9388b1b9b612cadec19cc0dc06))
 * feature  update icons migration schematics (#DS-4328) ([#1920](https://github.com/koobiq/angular-components/issues/1920)) ([6d45b2d](https://github.com/koobiq/angular-components/commit/6d45b2d8076fd31171d42bf0733caddb1b7b8147))

### Documentation

 * bug fix  anchor nesting in the table of contents (#DS-5468) ([#1954](https://github.com/koobiq/angular-components/issues/1954)) ([2f63855](https://github.com/koobiq/angular-components/commit/2f63855edd6ea528fa1ad47771a04dc3772fccd0))
 * bug fix  drop the resizing setup the dl long-text example cannot use ([281b60f](https://github.com/koobiq/angular-components/commit/281b60f28b50519853ef7d6b317841da268c5618))
 * bug fix  import local files (#DS-2960) ([#1796](https://github.com/koobiq/angular-components/issues/1796)) ([f319b11](https://github.com/koobiq/angular-components/commit/f319b11cdc993af1e9a67f805281e6f3caaa4bb9))
 * bug fix  keep focus in the icons search while typing (#DS-5459) ([#1968](https://github.com/koobiq/angular-components/issues/1968)) ([eaeaafd](https://github.com/koobiq/angular-components/commit/eaeaafd4fad05dc187cc5ef4b387f4aa5d03da19))
 * bug fix  migrate remaining decorators to signal APIs, flag stale isNew badges, add e2e smoke (#DS-5390) ([#1824](https://github.com/koobiq/angular-components/issues/1824)) ([8ae3eca](https://github.com/koobiq/angular-components/commit/8ae3eca1490ba1e9e5b09d08a160f862651e8ecd))
 * bug fix  resync the generated SEO artifacts with this line's content ([ae6ff30](https://github.com/koobiq/angular-components/commit/ae6ff3071ce174be497614addffe3a7f9364fe4d))
 * bug fix  show two-tone icons (#DS-4877) ([#1836](https://github.com/koobiq/angular-components/issues/1836)) ([65a3569](https://github.com/koobiq/angular-components/commit/65a35698ff9be8cd3f849f186217c39664b27e22))
 * docs  **actions-panel:** update extra counter example (#DS-5087) (#1965) ([undefined](https://github.com/koobiq/angular-components/commit/96230586ae3af3bfd6a74c7df33143dba551e829))
 * docs  **core:** document the module public API on the Core page (#DS-3201) (#1966) ([undefined](https://github.com/koobiq/angular-components/commit/6abad97ee20e677fb5c4d85122825594f2cbde09))
 * docs  **select:** document custom tag content via kbqSelectTagContent (#DS-5208) (#1838) ([undefined](https://github.com/koobiq/angular-components/commit/d9157e1cbfcc184af79ace267abee2ac55828a12))
 * docs  **sidepanel:** modal mode with close disabled (#DS-2313) (#1857) ([undefined](https://github.com/koobiq/angular-components/commit/fd801281ca0faadb11d54a265730ebdc8994ceaf))
 * feature  added fullscreen mode for examples (#DS-4019) ([#1957](https://github.com/koobiq/angular-components/issues/1957)) ([ec28ee7](https://github.com/koobiq/angular-components/commit/ec28ee77b923c23232f59d9c19e38183586a5fdb))
 * feature  improved SEO (#DS-4376) ([#1917](https://github.com/koobiq/angular-components/issues/1917)) ([cf321f9](https://github.com/koobiq/angular-components/commit/cf321f95b20214825569499e297839bcc8857153))

# 20.2.0 (2026-07-24)

### Koobiq

 * bug fix  **accordion:** errors following a full review of the component (#DS-5321) ([#1752](https://github.com/koobiq/angular-components/issues/1752)) ([097b0aa](https://github.com/koobiq/angular-components/commit/097b0aac6ecce572058132853589162b6c29d9a7))
 * bug fix  **alert:** errors following a full review of the component (#DS-5348) ([#1756](https://github.com/koobiq/angular-components/issues/1756)) ([6c031a0](https://github.com/koobiq/angular-components/commit/6c031a076843545297351969c0fd82ba5bc8d027))
 * bug fix  **badge:** async icon (#DS-5272) ([#1745](https://github.com/koobiq/angular-components/issues/1745)) ([bbb12c9](https://github.com/koobiq/angular-components/commit/bbb12c9bf2398826b4155f8c2f1a715f6c0b4aa2))
 * bug fix  **clamped-text:** proper external state control (#DS-5279) ([#1748](https://github.com/koobiq/angular-components/issues/1748)) ([059008a](https://github.com/koobiq/angular-components/commit/059008a6edd753a4607f1a982c4d5fa168a6b874))
 * bug fix  corrected billion formatter key for ru-RU (#DS-5286) ([#1726](https://github.com/koobiq/angular-components/issues/1726)) ([96c18b8](https://github.com/koobiq/angular-components/commit/96c18b80782b0cfe44a9a0312877e7328f9489d5))
 * bug fix  **docs:** ag-grid overlay example (#DS-5320) ([#1731](https://github.com/koobiq/angular-components/issues/1731)) ([f2d916f](https://github.com/koobiq/angular-components/commit/f2d916f9027543a4def133ec80a484f27e220318))
 * bug fix  **docs:** localized button-icon override (#DS-5318) ([#1771](https://github.com/koobiq/angular-components/issues/1771)) ([d15f4a9](https://github.com/koobiq/angular-components/commit/d15f4a9ebef30bf603fc1146ddb78bf39efb71f3))
 * bug fix  **dropdown:** added `progress` input (#DS-5314) ([#1743](https://github.com/koobiq/angular-components/issues/1743)) ([c497cc4](https://github.com/koobiq/angular-components/commit/c497cc47886ec1eed2ee5cde83280cdea5622010))
 * bug fix  **filter-bar:** re-render sub-components on runtime locale change (#DS-5289) ([#1730](https://github.com/koobiq/angular-components/issues/1730)) ([67fb756](https://github.com/koobiq/angular-components/commit/67fb7568d12f9add121542e7195d4b31c8a5708b))
 * bug fix  flaky docs prerender (#DS-5334) ([#1746](https://github.com/koobiq/angular-components/issues/1746)) ([e0658af](https://github.com/koobiq/angular-components/commit/e0658af31311e10cd1fd47faa25f40999a950420))
 * bug fix  flaky docs prerender build action (#DS-5334) ([#1736](https://github.com/koobiq/angular-components/issues/1736)) ([855bddc](https://github.com/koobiq/angular-components/commit/855bddc42c601c6a4fbbe5af6e055f4fb7fb1899))
 * bug fix  **inline-edit,autocomplete:** apply reposition & size recalculation (#DS-5327) ([#1729](https://github.com/koobiq/angular-components/issues/1729)) ([e25a3a3](https://github.com/koobiq/angular-components/commit/e25a3a35ee5eb55e5a0bc69c86d25b89e340a8f7))
 * bug fix  **navbar:** keep bento title visible while dropdown is open (#DS-5290) ([#1738](https://github.com/koobiq/angular-components/issues/1738)) ([6c05e35](https://github.com/koobiq/angular-components/commit/6c05e35914bdc2607491fb1708342eb100670a90))
 * bug fix  **navbar:** switch brand to two-line title automatically (#DS-4477) ([#1742](https://github.com/koobiq/angular-components/issues/1742)) ([813c64e](https://github.com/koobiq/angular-components/commit/813c64e79b1dae5eccd0e70eb85437cd6fd7cac5))
 * bug fix  **notification-center:** keep infinite scroll working at fractional browser zoom (#DS-5270) ([#1750](https://github.com/koobiq/angular-components/issues/1750)) ([73354c8](https://github.com/koobiq/angular-components/commit/73354c8b29c0dfbe88c7a0322df570f15ffeba34))
 * bug fix  prettier warnings ([#1722](https://github.com/koobiq/angular-components/issues/1722)) ([a274a04](https://github.com/koobiq/angular-components/commit/a274a04a54fbdcae42c51a518700613f1033217e))
 * bug fix  **search-expandable:** re-render on toggle() invoked from an external control (#DS-5313) ([#1723](https://github.com/koobiq/angular-components/issues/1723)) ([9bafa1e](https://github.com/koobiq/angular-components/commit/9bafa1ec5d707c4fd76e7b6b5352afbb59bf707a))
 * bug fix  **select, tree-select:** reduce hidden items counter width (#DS-4098) ([#1737](https://github.com/koobiq/angular-components/issues/1737)) ([f0f17a1](https://github.com/koobiq/angular-components/commit/f0f17a158dee8fc0ac61e0d62c8f3bba7b0fc4f6))
 * bug fix  **tags:** autocomplete add tag on blur (#DS-5352) ([#1761](https://github.com/koobiq/angular-components/issues/1761)) ([e2040d9](https://github.com/koobiq/angular-components/commit/e2040d9520a5af5cd5a068f512d0f59d632656fd))
 * bug fix  **timezone:** removed space from utc formatter (#DS-5298) ([#1741](https://github.com/koobiq/angular-components/issues/1741)) ([2e0d683](https://github.com/koobiq/angular-components/commit/2e0d6832661310c03d2fcbc00f88290426ba48a3))
 * feature  **core:** replace overlay offsetY gap with in-pane padding (#DS-3597) ([#1772](https://github.com/koobiq/angular-components/issues/1772)) ([1d6bb6b](https://github.com/koobiq/angular-components/commit/1d6bb6b9f8d8406f434b67f83583e351d903cfc4))
 * feature  **docs:** added AskAI function for docsearch (#DS-4628) ([#1720](https://github.com/koobiq/angular-components/issues/1720)) ([7a066de](https://github.com/koobiq/angular-components/commit/7a066de58f6d8788a87ea133a862b5e26c9b66ae))
 * feature  **filter-bar:** add input pipe (#DS-5189) ([#1749](https://github.com/koobiq/angular-components/issues/1749)) ([803ee1f](https://github.com/koobiq/angular-components/commit/803ee1fd035d6aa0e4c2cf9915bd40f3cdfa47b5))
 * feature  **filter-bar:** support custom compareWith for select and multiselect pipes (#DS-5191) ([#1721](https://github.com/koobiq/angular-components/issues/1721)) ([06e2352](https://github.com/koobiq/angular-components/commit/06e2352f4f6a7b5f42004ebab14d1d5a82d79179))
 * feature  icon-button - add typed size input, deprecate small (#DS-3595) ([#1747](https://github.com/koobiq/angular-components/issues/1747)) ([6bc78d4](https://github.com/koobiq/angular-components/commit/6bc78d4a4a247da83d5d650db79cab11a4207d83))
 * feature  **tabs:** redesign (#DS-4761) ([#1762](https://github.com/koobiq/angular-components/issues/1762)) ([d175f9d](https://github.com/koobiq/angular-components/commit/d175f9dd359270ba79ff5b3d52b53ce40a1d96cb))
 * feature  **tooltip:** show only one tooltip at a time (#DS-4856) ([#1759](https://github.com/koobiq/angular-components/issues/1759)) ([a00fa7b](https://github.com/koobiq/angular-components/commit/a00fa7b58ad75a6f868493f6ccf2b3d778ee8271))

# 20.1.0 (2026-07-10)

### Koobiq

 * bug fix  **alert:** use background-contrast-less for default alert variant (#DS-5154) ([#1646](https://github.com/koobiq/angular-components/issues/1646)) ([ddad1e5](https://github.com/koobiq/angular-components/commit/ddad1e5761c85729b77436d3422aae3ef6e676dc))
 * bug fix  **breadcrumbs:** align padding on dropdown-trigger breadcrumb item (#DS-5124) ([#1701](https://github.com/koobiq/angular-components/issues/1701)) ([a4d9233](https://github.com/koobiq/angular-components/commit/a4d9233595d4f0206853410c3065668f18b6a84e))
 * bug fix  **breadcrumbs:** close result dropdown when no hidden items (#DS-4578) ([#1675](https://github.com/koobiq/angular-components/issues/1675)) ([5778159](https://github.com/koobiq/angular-components/commit/577815966de24deb235b57485111d77cc12afac7))
 * bug fix  button-group replaced gap with background-clip (#DS-5112) ([#1691](https://github.com/koobiq/angular-components/issues/1691)) ([cbbf768](https://github.com/koobiq/angular-components/commit/cbbf7682043a3061f8f41c8d3863df6f85b87edd))
 * bug fix  **button-toggle:** proper alignment on stretched (#DS-5237) ([#1696](https://github.com/koobiq/angular-components/issues/1696)) ([3649bff](https://github.com/koobiq/angular-components/commit/3649bffffea41cd9a62d871d9f8e985d31d15042))
 * bug fix  **checkbox:** clickable zone cursor (#DS-5156) ([#1650](https://github.com/koobiq/angular-components/issues/1650)) ([3ead7cc](https://github.com/koobiq/angular-components/commit/3ead7ccd8310c514a9e3d7ca80cc699514e0d6db))
 * bug fix  **docs:** errors following a full review of the app (#DS-5310) ([#1716](https://github.com/koobiq/angular-components/issues/1716)) ([2fe2183](https://github.com/koobiq/angular-components/commit/2fe21833485969c65ac0c8d884c2b1bd0d7a58e0))
 * bug fix  **docs:** live example reset button styles (#DS-5213) ([#1659](https://github.com/koobiq/angular-components/issues/1659)) ([d6bfc3f](https://github.com/koobiq/angular-components/commit/d6bfc3ff866c1c90fd0087b369c2cbf317c3f614))
 * bug fix  **docs:** parse h2 headings ([#1702](https://github.com/koobiq/angular-components/issues/1702)) ([70074be](https://github.com/koobiq/angular-components/commit/70074be81a8050e9d4fec8b3ce1911ee87f9b338))
 * bug fix  **docs:** restore example source copying for live example viewer ([#1715](https://github.com/koobiq/angular-components/issues/1715)) ([feda9cb](https://github.com/koobiq/angular-components/commit/feda9cb0e724cba29923ff9685e06423a6dfc28a))
 * bug fix  **dropdown:** correct offsetY for explicit yPosition='above' (#DS-5168) ([#1648](https://github.com/koobiq/angular-components/issues/1648)) ([235b907](https://github.com/koobiq/angular-components/commit/235b9072084e4cf22278053517974b5d760f6ba8))
 * bug fix  **filter-bar:** errors following a full review of the component (#DS-5302) ([#1714](https://github.com/koobiq/angular-components/issues/1714)) ([3d90ad2](https://github.com/koobiq/angular-components/commit/3d90ad20b71865c2b420739c46739d159bdaf776))
 * bug fix  **filter-bar:** render pipe-select options on first open when templates arrive late (#DS-5263) ([#1718](https://github.com/koobiq/angular-components/issues/1718)) ([0741cc4](https://github.com/koobiq/angular-components/commit/0741cc401cc74f05766652b381548f712cfb68cb))
 * bug fix  **filter-bar:** restore keyboard focus ring on pipe trigger after selection (#DS-3829) ([#1694](https://github.com/koobiq/angular-components/issues/1694)) ([17317fb](https://github.com/koobiq/angular-components/commit/17317fb32ed11bf86f30f9d10c3cc6f41f577259))
 * bug fix  guard DOM geometry calls with isBrowser (#DS-5266) ([#1695](https://github.com/koobiq/angular-components/issues/1695)) ([e702d55](https://github.com/koobiq/angular-components/commit/e702d5549143dc92c7573fcefac737002d5c4c21))
 * bug fix  **icon:** use contrast color for filled warning icon-item (#DS-5085) ([#1643](https://github.com/koobiq/angular-components/issues/1643)) ([f07e6cf](https://github.com/koobiq/angular-components/commit/f07e6cf2165fd7ea821d8cdd17f6ae6506094bf7))
 * bug fix  **inline-edit:** handle tab order according to UX guidelines (#DS-4810) ([#1667](https://github.com/koobiq/angular-components/issues/1667)) ([87afa15](https://github.com/koobiq/angular-components/commit/87afa15e7405314e3907cb40ad3c203b8bd090e9))
 * bug fix  **inline-edit:** hide empty tooltip when validationTooltip is falsy (#DS-5170) ([#1653](https://github.com/koobiq/angular-components/issues/1653)) ([804aa1e](https://github.com/koobiq/angular-components/commit/804aa1e6185f72c79593fb6a25cc1719d3cf0d92))
 * bug fix  **inline-edit:** wrap action buttons to support opacity-based palette (#DS-5219) ([#1661](https://github.com/koobiq/angular-components/issues/1661)) ([2e93698](https://github.com/koobiq/angular-components/commit/2e93698a0e1fb6a48f41583a56ae687d327988b4))
 * bug fix  **notification-center, popover:** re-apply stickToWindow position on window resize (#DS-4248) ([#1697](https://github.com/koobiq/angular-components/issues/1697)) ([c183a1b](https://github.com/koobiq/angular-components/commit/c183a1bb75007688b434655f15e10e25daf65af1))
 * bug fix  **notification-center:** add infinite scroll, delete events and loading states (#DS-5164) ([#1698](https://github.com/koobiq/angular-components/issues/1698)) ([af6e64f](https://github.com/koobiq/angular-components/commit/af6e64fee148d75af88cca854b0af1a332aadb9a))
 * bug fix  **notification-center:** scroll load-more spinner and error row into view (#DS-5183) ([#1699](https://github.com/koobiq/angular-components/issues/1699)) ([931cce1](https://github.com/koobiq/angular-components/commit/931cce1846350ff528fd81f08308b68a163fff1e))
 * bug fix  **overflow-items,actions-panel:** flaky visibility recalculations (#DS-5130) ([#1634](https://github.com/koobiq/angular-components/issues/1634)) ([49d6ff9](https://github.com/koobiq/angular-components/commit/49d6ff922bc710dfd2af62542cb0eee0efa45850))
 * bug fix  **radio:** apply labelPosition properly (#DS-4571) ([#1672](https://github.com/koobiq/angular-components/issues/1672)) ([b41a1f8](https://github.com/koobiq/angular-components/commit/b41a1f854ab08a94f2c65547f681821aa74c66b7))
 * bug fix  **scrollbar:** theme corner, track and resizer of nested scrollbars (#DS-5152) ([#1655](https://github.com/koobiq/angular-components/issues/1655)) ([7fc18b4](https://github.com/koobiq/angular-components/commit/7fc18b41bf5197234266efcc7d6f2eb14bc10770))
 * bug fix  **select:** reset FormControl after clear (#DS-5182) ([#1658](https://github.com/koobiq/angular-components/issues/1658)) ([18ea72f](https://github.com/koobiq/angular-components/commit/18ea72feb8365c9b53ebbcb27d993fea8d8aab3e))
 * bug fix  style errors ([#1654](https://github.com/koobiq/angular-components/issues/1654)) ([7d9f395](https://github.com/koobiq/angular-components/commit/7d9f3958a20ae74b706ce5eb9d9082c57ec50683))
 * bug fix  **tabs:** border radius (#DS-5121) ([#1651](https://github.com/koobiq/angular-components/issues/1651)) ([2c83402](https://github.com/koobiq/angular-components/commit/2c83402bb4d31e7fc5679d5dd2cd7c1e8881b9e8))
 * bug fix  **tags:** autocomplete create tag (#DS-5172) ([#1652](https://github.com/koobiq/angular-components/issues/1652)) ([f771ec9](https://github.com/koobiq/angular-components/commit/f771ec9251485983b710468d5e81c54c316d94d2))
 * bug fix  **tags:** prevent focus-back loop in eventCoalescing mode (#DS-5236) ([#1687](https://github.com/koobiq/angular-components/issues/1687)) ([f342ec6](https://github.com/koobiq/angular-components/commit/f342ec6d423b7dbd507d5f79acf9b978a2a0fec3))
 * bug fix  **textarea:** canGrow limit when maxRows (#DS-5158) ([#1657](https://github.com/koobiq/angular-components/issues/1657)) ([1be11b8](https://github.com/koobiq/angular-components/commit/1be11b8aac249d220f59caa4e121d2081d1b35ad))
 * bug fix  **title:** center tooltip on the trigger instead of edge-anchoring (#DS-2561) ([#1670](https://github.com/koobiq/angular-components/issues/1670)) ([6c3e55a](https://github.com/koobiq/angular-components/commit/6c3e55aa221bbad16ef41e18ad992d8865a88987))
 * bug fix  **title:** don't show tooltip for imperceptible sub-pixel clip (#DS-4292) ([#1684](https://github.com/koobiq/angular-components/issues/1684)) ([89f3a8b](https://github.com/koobiq/angular-components/commit/89f3a8b570f766669d8cadd39b1751af103f03be))
 * bug fix  **tree-select:** add missing takeUntil to prevent subscription leaks (#DS-5143) ([#1688](https://github.com/koobiq/angular-components/issues/1688)) ([f14a571](https://github.com/koobiq/angular-components/commit/f14a571c5f2adf8dbd31cdc2762458b3c414a21a))
 * bug fix  **tree:** correct node toggle icon color in disabled states (#DS-390) ([#1669](https://github.com/koobiq/angular-components/issues/1669)) ([96fee28](https://github.com/koobiq/angular-components/commit/96fee28c63606a4d6570b6a913f39b5cb1a85850))
 * feature  add presentational country flag component and docs (#DS-1405) ([#1711](https://github.com/koobiq/angular-components/issues/1711)) ([7c3bdd8](https://github.com/koobiq/angular-components/commit/7c3bdd8229b20a4db97c7d8f1e0f96ef520d3330))
 * feature  **core:** added KbqShadowDomOverlayContainer (#DS-5203) ([#1647](https://github.com/koobiq/angular-components/issues/1647)) ([49b195e](https://github.com/koobiq/angular-components/commit/49b195e9ea66a0b8d995424c1c852cfd09e4ab9c))
 * feature  **file-upload:** add filesChange/fileChange outputs and fix two-way binding (#DS-3700) ([#1663](https://github.com/koobiq/angular-components/issues/1663)) ([b8772ba](https://github.com/koobiq/angular-components/commit/b8772ba6b25f512c19139c46c99552caa6101697))
 * feature  **list, select, tree, tree-select:** unify Ctrl/Cmd+A select-all across (#DS-3102) ([#1690](https://github.com/koobiq/angular-components/issues/1690)) ([5462862](https://github.com/koobiq/angular-components/commit/54628628e14b2b9261ccfa61f7cbc0438a5d0d98))
 * feature  **modal:** added caption to header (#DS-4542) ([#1662](https://github.com/koobiq/angular-components/issues/1662)) ([3ee7a3a](https://github.com/koobiq/angular-components/commit/3ee7a3ab3071afcd22f9f875f7f9757a6cb4cdd5))
 * feature  **table:** added mode disabling row hover bg-color (#DS-5234) ([#1685](https://github.com/koobiq/angular-components/issues/1685)) ([8a4ef8d](https://github.com/koobiq/angular-components/commit/8a4ef8dd39a6ef229974a0edede4f49c8b3ddb4c))
 * feature  **title:** support custom content and multiple text elements (#DS-3672) ([#1645](https://github.com/koobiq/angular-components/issues/1645)) ([10d79fe](https://github.com/koobiq/angular-components/commit/10d79fe3ffe8b7ab355f246c8c5512105117ae9a))
 * feature  **username:** add search text function with examples (#DS-5132) ([#1664](https://github.com/koobiq/angular-components/issues/1664)) ([87d95aa](https://github.com/koobiq/angular-components/commit/87d95aa14f09e9020d2a04ecbe5b2776709fea44))

# 20.0.0 (2026-06-17)

### Components

 * feature  setup required angular version to `>=20.0.0` (#DS-5078) ([#1631](https://github.com/koobiq/angular-components/issues/1631)) ([db33849](https://github.com/koobiq/angular-components/commit/db33849eb34399f70ab56dbba07e82438bcebb96))

### Koobiq

 * bug fix  after update (#DS-5079) ([#1622](https://github.com/koobiq/angular-components/issues/1622)) ([e5aee74](https://github.com/koobiq/angular-components/commit/e5aee740c7e97f86244e6effb75384b317ee134a))
 * bug fix  **breadcrumbs:** removed item rendering flick (#DS-4622) ([#1579](https://github.com/koobiq/angular-components/issues/1579)) ([3b309a4](https://github.com/koobiq/angular-components/commit/3b309a41655a51dc0474a85f4f680eff96b35ac0))
 * bug fix  **button:** block clicks and ENTER/SPACE on disabled anchor hosts (#DS-4364) ([#1630](https://github.com/koobiq/angular-components/issues/1630)) ([0893969](https://github.com/koobiq/angular-components/commit/0893969ce041f00863ff4ca0ed6a446bf9bcf20f))
 * bug fix  **code-block:** show viewAll on overflow (#DS-4920) ([#1602](https://github.com/koobiq/angular-components/issues/1602)) ([96b8ed7](https://github.com/koobiq/angular-components/commit/96b8ed7bc5021e43d9cd7594bf3fe3f388fb1078))
 * bug fix  **content-panel,modal,popover,sidepanel:** overflow shadow (#DS-4890) ([#1626](https://github.com/koobiq/angular-components/issues/1626)) ([c6d1492](https://github.com/koobiq/angular-components/commit/c6d149219035b26be3ec9c14a9d17c034e31dbb3))
 * bug fix  **docs:** scroll to anchor (#DS-4338) ([#1628](https://github.com/koobiq/angular-components/issues/1628)) ([7305f47](https://github.com/koobiq/angular-components/commit/7305f473364dbf57f93f3c7b5f39b45afc2e1e1f))
 * bug fix  **filter-bar:** default size for pipe popover (#DS-5184) ([#1642](https://github.com/koobiq/angular-components/issues/1642)) ([d5bbcac](https://github.com/koobiq/angular-components/commit/d5bbcac347d40f2803e360ceb8e63c7298dc0c03))
 * bug fix  **select:** guard against null match elements in hidden-items calc (#DS-5115) ([#1623](https://github.com/koobiq/angular-components/issues/1623)) ([3d86d38](https://github.com/koobiq/angular-components/commit/3d86d38fa6c22ab7cf67cc9580d59807d756c215))
 * bug fix  **select:** unsubscribe delayed options.changes to prevent overlay teardown error (#DS-5161) ([#1624](https://github.com/koobiq/angular-components/issues/1624)) ([cf7f147](https://github.com/koobiq/angular-components/commit/cf7f14739a66f535a91a1b967999dad1d7e52434))
 * bug fix  **tabs:** disabled pagination button color (#DS-5022) ([#1599](https://github.com/koobiq/angular-components/issues/1599)) ([f6321e4](https://github.com/koobiq/angular-components/commit/f6321e4e2543305218d7cee4d647416a6b4e740a))
 * bug fix  **tabs:** icon only tab label (#DS-5084) ([#1600](https://github.com/koobiq/angular-components/issues/1600)) ([e663d6b](https://github.com/koobiq/angular-components/commit/e663d6b0babacf63a9348c638d44a29be35a309a))
 * bug fix  **tooltip,popover:** restore background lost after angular 20 migration (#DS-5079) ([#1618](https://github.com/koobiq/angular-components/issues/1618)) ([a3d976d](https://github.com/koobiq/angular-components/commit/a3d976da1d770d842a10c4eaaa112bc7abdded48))
 * bug fix  **top-bar:** positioning (#DS-4934) ([#1609](https://github.com/koobiq/angular-components/issues/1609)) ([f0fb274](https://github.com/koobiq/angular-components/commit/f0fb27456c0158d16baebd81026a0f4a4e13fc8f))
 * bug fix  **tree:** sync action button background with option state in multiple selection (#DS-5113) ([#1621](https://github.com/koobiq/angular-components/issues/1621)) ([7017135](https://github.com/koobiq/angular-components/commit/7017135f21893514ef70a2b0008f213362a4f1b5))
 * bug fix  unify hover and keyboard-focus highlight (#DS-4584) ([#1608](https://github.com/koobiq/angular-components/issues/1608)) ([ad89f0f](https://github.com/koobiq/angular-components/commit/ad89f0f409593920399be70d3ff6e0e754e04d8c))
 * feature  angular 20 (#DS-5079) ([#1585](https://github.com/koobiq/angular-components/issues/1585)) ([17bc91d](https://github.com/koobiq/angular-components/commit/17bc91dd32f31c37196b2b722b11725825301a91))
 * feature  **core:** add kbqHighlightBackground pipe (#DS-4812) ([#1604](https://github.com/koobiq/angular-components/issues/1604)) ([94af2d8](https://github.com/koobiq/angular-components/commit/94af2d803d73c2e666919183c0b4be8b506253a1))
 * feature  **core:** add locale-aware date formatter pipes (#DS-4811) ([#1619](https://github.com/koobiq/angular-components/issues/1619)) ([bf8e195](https://github.com/koobiq/angular-components/commit/bf8e195556f7fe182305a49a2d7588b5332372d6))
 * feature  **core:** add overflow shadow directives (#DS-3478) ([#1633](https://github.com/koobiq/angular-components/issues/1633)) ([2d9a212](https://github.com/koobiq/angular-components/commit/2d9a212ad6bb1e1d5ec3e4fb6ab651d2ff5e00c3))
 * feature  **link:** prevent underline propagation to custom content (#DS-4145) ([#1606](https://github.com/koobiq/angular-components/issues/1606)) ([2b5b9de](https://github.com/koobiq/angular-components/commit/2b5b9dedead7dc46f7ad3557d57602d8bcc91515))
 * feature  **tree:** add selectable input to KbqTreeOption (#DS-4276) ([#1629](https://github.com/koobiq/angular-components/issues/1629)) ([7419e0b](https://github.com/koobiq/angular-components/commit/7419e0b41d79701f860e912f88920c9919beb6e1))

# 19.8.0 (2026-05-26)

### Koobiq

 * bug fix  **accordion:** errors with ssr (#DS-5060) ([#1564](https://github.com/koobiq/angular-components/issues/1564)) ([58fa28d](https://github.com/koobiq/angular-components/commit/58fa28dee8867daf88223df297b5827e678074e2))
 * bug fix  add tag input autofill styles (#DS-4958) ([#1569](https://github.com/koobiq/angular-components/issues/1569)) ([fc78fcc](https://github.com/koobiq/angular-components/commit/fc78fcc39313e9943ab46804d4ff04556754b6e4))
 * bug fix  **code-block:** update filled background and actionbar styling (#DS-4954) ([#1578](https://github.com/koobiq/angular-components/issues/1578)) ([2ba6d89](https://github.com/koobiq/angular-components/commit/2ba6d898a784f308370df10e9b82d70c16c0dc0a))
 * bug fix  **core:** use groups with form-field properly (#DS-5063) ([#1565](https://github.com/koobiq/angular-components/issues/1565)) ([a95e8ca](https://github.com/koobiq/angular-components/commit/a95e8ca72a8e4d275bbfeb6b913a7e9783d161f5))
 * bug fix  **datepicker:** removed legacy polyfill (#DS-5054) ([#1548](https://github.com/koobiq/angular-components/issues/1548)) ([5c4f68e](https://github.com/koobiq/angular-components/commit/5c4f68e5c9baccb22e8922e03e7076e1f3e105a1))
 * bug fix  **docs:** pages content cache (#DS-4377) ([#1520](https://github.com/koobiq/angular-components/issues/1520)) ([36a42b0](https://github.com/koobiq/angular-components/commit/36a42b03bf24ec33796b191b8b908f9a668d0936))
 * bug fix  **docs:** remove md code bg overrides (#DS-5024) ([#1547](https://github.com/koobiq/angular-components/issues/1547)) ([469b625](https://github.com/koobiq/angular-components/commit/469b6257bda8d431cdf1f7eb55ab4cfe670918dd))
 * bug fix  **docs:** welcome page preview (#DS-4883) ([#1544](https://github.com/koobiq/angular-components/issues/1544)) ([43047a4](https://github.com/koobiq/angular-components/commit/43047a4bc6820f2e86b1c05eea2f766279408408))
 * bug fix  **dropdown, navbar:** positioning (#DS-4934) ([#1571](https://github.com/koobiq/angular-components/issues/1571)) ([82b960c](https://github.com/koobiq/angular-components/commit/82b960c4faaa458db43f2d7e908f3b3876cd8668))
 * bug fix  **icon:** replace CSS class-based icon usages with [kbq-icon] binding (#DS-5093) ([#1586](https://github.com/koobiq/angular-components/issues/1586)) ([b8767c6](https://github.com/koobiq/angular-components/commit/b8767c6134e6520cc20b31fe01d0d00bb8de73ec))
 * bug fix  **inline-edit:** returned text truncation (#DS-5061) ([#1554](https://github.com/koobiq/angular-components/issues/1554)) ([4b5afd7](https://github.com/koobiq/angular-components/commit/4b5afd7cfa52eadfcb793690ce8159ae31f86dba))
 * bug fix  **navbar:** icon color for active state in kbq-navbar-item (#DS-5019) ([#1572](https://github.com/koobiq/angular-components/issues/1572)) ([5589c17](https://github.com/koobiq/angular-components/commit/5589c17c3825a0e4b6198ef42f837e2f93a0b61d))
 * bug fix  **navbar:** unexpected tooltip after click (#DS-5043) ([#1573](https://github.com/koobiq/angular-components/issues/1573)) ([5a97c22](https://github.com/koobiq/angular-components/commit/5a97c22a1abcffd2041f1fd4e40f61739148b173))
 * bug fix  **navbar:** update collapsed text in tooltip (#DS-5092) ([#1587](https://github.com/koobiq/angular-components/issues/1587)) ([c77b0c0](https://github.com/koobiq/angular-components/commit/c77b0c0cbd1ef7bae376f9d1110a9df04f34379d))
 * bug fix  **popover:** replace max-width with width on size classes (#DS-2751) ([#1588](https://github.com/koobiq/angular-components/issues/1588)) ([0cb1fda](https://github.com/koobiq/angular-components/commit/0cb1fda93699c58e694f79d3d0b78acb9fe5235e))
 * bug fix  **scrollbar:** dark theme tokens selector (#DS-5039) ([#1552](https://github.com/koobiq/angular-components/issues/1552)) ([731670e](https://github.com/koobiq/angular-components/commit/731670eb6d870c440f28205c23274de7b9156beb))
 * bug fix  **select, timezone:** option tooltip not triggering on overflowing text (#DS-5091) ([#1590](https://github.com/koobiq/angular-components/issues/1590)) ([caecc31](https://github.com/koobiq/angular-components/commit/caecc3198f9d8be4ea05226b4a5d116a49c2abc0))
 * bug fix  **select, tree-select:** keyboard focus on single-option list (#DS-4913) ([#1584](https://github.com/koobiq/angular-components/issues/1584)) ([6feb747](https://github.com/koobiq/angular-components/commit/6feb74773c65db2da5d5ee0ed9171744174835bc))
 * bug fix  **select:** fixed width after open (#DS-5028) ([#1566](https://github.com/koobiq/angular-components/issues/1566)) ([add6ed8](https://github.com/koobiq/angular-components/commit/add6ed82b80221d217d210fcd3e0c0ade89e81e6))
 * bug fix  **select:** incorrect calculation of hidden items  (#DS-4904) ([#1551](https://github.com/koobiq/angular-components/issues/1551)) ([afd248d](https://github.com/koobiq/angular-components/commit/afd248d834a8b815b21a57ccbe0eaf6e56416740))
 * bug fix  **select:** incorrect selected value when using virtual scrolling (#DS-5020) ([#1580](https://github.com/koobiq/angular-components/issues/1580)) ([cde1f38](https://github.com/koobiq/angular-components/commit/cde1f38a0c81be65e8669383a4fa08ad42d3907c))
 * bug fix  **sidepanel:** add type="button" to close button to prevent form submission (#DS-2889) ([#1555](https://github.com/koobiq/angular-components/issues/1555)) ([33102a8](https://github.com/koobiq/angular-components/commit/33102a80d2652f8c7dd2416f9feca9f0ca69599a))
 * bug fix  stackblitz toast examples (#DS-5007) ([#1581](https://github.com/koobiq/angular-components/issues/1581)) ([6a2dc4c](https://github.com/koobiq/angular-components/commit/6a2dc4c95e72e8941f655af1135d87cd9b1f07fc))
 * bug fix  **tags:** selectable tag tabindex, tag toggle by click (#DS-4322) ([#1543](https://github.com/koobiq/angular-components/issues/1543)) ([c9d87cc](https://github.com/koobiq/angular-components/commit/c9d87ccb73aec9d49157c5a72626759a67bbe0bd))
 * bug fix  **timepicker:** incorrect status for async validators (#DS-5038) ([#1553](https://github.com/koobiq/angular-components/issues/1553)) ([20a903f](https://github.com/koobiq/angular-components/commit/20a903f97779a359ff042bbafaa90a2f72acacb5))
 * bug fix  **toast:** cleanup overlay lifecycle and template handling (#DS-3225, #DS-3408, #DS-3409) ([#1589](https://github.com/koobiq/angular-components/issues/1589)) ([c58f62a](https://github.com/koobiq/angular-components/commit/c58f62ae5bc9d94a2d5fa3080c9beac31fe9a463))
 * bug fix  **top-bar:** remove redundant selector in top-bar (#DS-4531) ([#1594](https://github.com/koobiq/angular-components/issues/1594)) ([3b216dd](https://github.com/koobiq/angular-components/commit/3b216dd877c12ff16fe0cd2281ff874800fc41bc))
 * bug fix  **top-bar:** specified selectors to exclude breadcrumb items (#DS-5023) ([#1595](https://github.com/koobiq/angular-components/issues/1595)) ([e5edf0b](https://github.com/koobiq/angular-components/commit/e5edf0bd90cf76573d7d9bd2095605cc70a46004))
 * bug fix  **tree:** keep ngModel selection toggleable after dataSource.data change (#DS-5053) ([#1591](https://github.com/koobiq/angular-components/issues/1591)) ([a9fa942](https://github.com/koobiq/angular-components/commit/a9fa9421f49a465a622f94c892a1a6396329594e))
 * feature  **autocomplete,dropdown:** set panel min width to 200px (#DS-4067) ([#1597](https://github.com/koobiq/angular-components/issues/1597)) ([7cf80ee](https://github.com/koobiq/angular-components/commit/7cf80ee05ec408ca14d8c5839bf1d8b3591f8282))
 * feature  **code-block:** added highlight.js language provider (#DS-3178) ([#1593](https://github.com/koobiq/angular-components/issues/1593)) ([cf59f23](https://github.com/koobiq/angular-components/commit/cf59f2367b54e2d43c3ca43becad6a7505030965))
 * feature  **docs:** use top-bar styling instead of customized docs-navbar ([#1576](https://github.com/koobiq/angular-components/issues/1576)) ([de9f39a](https://github.com/koobiq/angular-components/commit/de9f39a4bf757e532cc24141b3a037b783c2cc7a))
 * feature  **dropdown:** add center option for x-axis (#DS-5040) ([#1598](https://github.com/koobiq/angular-components/issues/1598)) ([641d0b5](https://github.com/koobiq/angular-components/commit/641d0b59d8063ae67427e54f79512672f65fc0ad))
 * feature  **form-field:** update label color token (#DS-2800) ([#1575](https://github.com/koobiq/angular-components/issues/1575)) ([9026cff](https://github.com/koobiq/angular-components/commit/9026cff8f3d2cf6d7012d1b59d7111df71981126))
 * feature  **icon,file-upload,dropdown,link:** add SVG icon registry (#DS-2718) ([#1528](https://github.com/koobiq/angular-components/issues/1528)) ([c0fc1f6](https://github.com/koobiq/angular-components/commit/c0fc1f6260b7d9552187672dbcb01073a300c889))
 * feature  **inline-edit:** add customizable panel class (#DS-4975) ([#1546](https://github.com/koobiq/angular-components/issues/1546)) ([27e8992](https://github.com/koobiq/angular-components/commit/27e8992a272a24631eeaf09116bb0f041b1a40ef))
 * feature  **select:** added scroll events (#DS-3551) ([#1550](https://github.com/koobiq/angular-components/issues/1550)) ([d7545d1](https://github.com/koobiq/angular-components/commit/d7545d1d7c2a8bd65d28518e9508ed3d86f9c119))

# 19.7.0 (2026-04-29)

### Koobiq

 * bug fix  allow iframe for examples in stable documentation ([3c2fd9c](https://github.com/koobiq/angular-components/commit/3c2fd9c1ce89258b19116e96e0888d4e5895c182))
 * bug fix  **breadcrumbs:** overflow handling to include margin (#DS-4909) ([#1514](https://github.com/koobiq/angular-components/issues/1514)) ([6b9246c](https://github.com/koobiq/angular-components/commit/6b9246c021342195451be1572355eb21b36b93f6))
 * bug fix  **docs:** icon preview modal download colored SVG (#DS-4892) ([#1508](https://github.com/koobiq/angular-components/issues/1508)) ([5cb21c3](https://github.com/koobiq/angular-components/commit/5cb21c37ace16afe7f8fad1aa5fabcf101cd8eda))
 * bug fix  **docs:** show example source (#DS-5008) ([#1503](https://github.com/koobiq/angular-components/issues/1503)) ([03a2432](https://github.com/koobiq/angular-components/commit/03a24326e250e08fe1321f5ed5be1b8a716825fe))
 * bug fix  **input:** autofill bg overlap on focus border (#DS-4950) ([#1518](https://github.com/koobiq/angular-components/issues/1518)) ([ed90e11](https://github.com/koobiq/angular-components/commit/ed90e11378b4cb3396ada5e25d8247ee2ed11275))
 * bug fix  **option:** prevent scroll on hover (#DS-4907) ([#1507](https://github.com/koobiq/angular-components/issues/1507)) ([f215c25](https://github.com/koobiq/angular-components/commit/f215c2561137a98892c1f9a5539b6b47072e7980))
 * bug fix  **select:** added triggerValuesLimit (#DS-4993) ([#1505](https://github.com/koobiq/angular-components/issues/1505)) ([856a759](https://github.com/koobiq/angular-components/commit/856a7595f431d6c0716b400547cbffb55d75bc9b))
 * bug fix  **select:** preselected values (#DS-4994) ([#1504](https://github.com/koobiq/angular-components/issues/1504)) ([cf1c736](https://github.com/koobiq/angular-components/commit/cf1c73612cb5e1a26eb02b984c3b31eb40cc4b91))
 * bug fix  **tags:** separator handling on empty input value (#DS-5009) ([#1519](https://github.com/koobiq/angular-components/issues/1519)) ([41d253f](https://github.com/koobiq/angular-components/commit/41d253fdd5762a4bae020c04e4f3504bd084d996))
 * bug fix  **timezone:** use select tokens (#DS-4901) ([#1516](https://github.com/koobiq/angular-components/issues/1516)) ([52140a9](https://github.com/koobiq/angular-components/commit/52140a98e795af1ab8d32ef0ef6ae66117c98d55))
 * bug fix  **visual:** add background to tooltip inner element (#DS-4956) ([#1513](https://github.com/koobiq/angular-components/issues/1513)) ([21dd545](https://github.com/koobiq/angular-components/commit/21dd54518a661ae5427450a11337e664a86195ab))
 * feature  **modal:** make `KbqModalService` and `KbqModalControlService` providedIn root (#DS-3287) ([#1502](https://github.com/koobiq/angular-components/issues/1502)) ([4c304d7](https://github.com/koobiq/angular-components/commit/4c304d713a793bf4e13fad3809f64905bb2bd5a2))
 * feature  **tags:** call onChange only on UI-initiated changes (#DS-4742) ([#1488](https://github.com/koobiq/angular-components/issues/1488)) ([c20500e](https://github.com/koobiq/angular-components/commit/c20500eb5b0d57257683986a4e41993b87217611))

# 19.6.0 (2026-04-16)

### Koobiq

 * bug fix  **autocomplete:** handle click/input in shadow-dom parent (#DS-4801) ([#1452](https://github.com/koobiq/angular-components/issues/1452)) ([3b1e324](https://github.com/koobiq/angular-components/commit/3b1e324069bc72d8621ba0f0ee06cee4810957e3))
 * bug fix  **datepicker:** incorrect status for async validators (#DS-4822) ([#1489](https://github.com/koobiq/angular-components/issues/1489)) ([d51e895](https://github.com/koobiq/angular-components/commit/d51e8954b8deda218000d6831e56540dce97bbf8))
 * bug fix  **docs:** callout css var typo ([#1483](https://github.com/koobiq/angular-components/issues/1483)) ([847ecda](https://github.com/koobiq/angular-components/commit/847ecdad5d5c8514ce81692832eed68195da17d0))
 * bug fix  **filter-bar:** layout for datetime pipe (#DS-4882) ([#1476](https://github.com/koobiq/angular-components/issues/1476)) ([e6b2c54](https://github.com/koobiq/angular-components/commit/e6b2c541dc7dbe1255e110e5c24475cc407278f3))
 * bug fix  **filter-bar:** select all with filtered options (#DS-4884) ([#1479](https://github.com/koobiq/angular-components/issues/1479)) ([df9772f](https://github.com/koobiq/angular-components/commit/df9772fe5185d1d4901b33be4e325cde74249df3))
 * bug fix  **form-field:** arrow padding (#DS-4824) ([#1439](https://github.com/koobiq/angular-components/issues/1439)) ([0a3bf15](https://github.com/koobiq/angular-components/commit/0a3bf15b9e81a039d4e402ff409ed45d782001ec))
 * bug fix  **inline-edit:** enable clickable content (#DS-4798) ([#1441](https://github.com/koobiq/angular-components/issues/1441)) ([3343ff7](https://github.com/koobiq/angular-components/commit/3343ff7d05ef2796efb5aa0794d17bbeac7eea3c))
 * bug fix  **inline-edit:** update menu mask bg, add menu E2E test (#DS-4722) ([#1486](https://github.com/koobiq/angular-components/issues/1486)) ([93b7473](https://github.com/koobiq/angular-components/commit/93b7473a3a73dae79a8b8852c32a049abcad4825))
 * bug fix  jest worker ([#1499](https://github.com/koobiq/angular-components/issues/1499)) ([267cd55](https://github.com/koobiq/angular-components/commit/267cd55ad66185a77a2163b6c319dc3b5c004dcb))
 * bug fix  **link:** outline width (#DS-4850) ([#1450](https://github.com/koobiq/angular-components/issues/1450)) ([bf1581a](https://github.com/koobiq/angular-components/commit/bf1581a7f1bbde74a4dedf5642f21c173a5999c3))
 * bug fix  **list:** unexpected gradient with action-button (#DS-4848) ([#1485](https://github.com/koobiq/angular-components/issues/1485)) ([e57cd48](https://github.com/koobiq/angular-components/commit/e57cd48d04cf451bf808191aee55d6be1f22e211))
 * bug fix  **markdown:** link focus outline (#DS-4849) ([#1438](https://github.com/koobiq/angular-components/issues/1438)) ([d13c373](https://github.com/koobiq/angular-components/commit/d13c3732fb20466769886deec3831ef28d515f71))
 * bug fix  **modal:** unregister modal ref after close (#DS-4755) ([#1436](https://github.com/koobiq/angular-components/issues/1436)) ([6f675b0](https://github.com/koobiq/angular-components/commit/6f675b04fbed0e35be19052ad47abb3c725a28af))
 * bug fix  **progress-spinner:** custom line height breaks animation (#DS-4799) ([#1445](https://github.com/koobiq/angular-components/issues/1445)) ([fdd75e4](https://github.com/koobiq/angular-components/commit/fdd75e442e284d012c5cf5713cc2a777ff388a19))
 * bug fix  **select, tree-select:** caption in options (#DS-4885) ([#1487](https://github.com/koobiq/angular-components/issues/1487)) ([3b4f235](https://github.com/koobiq/angular-components/commit/3b4f2358f1914ce905cd703677e6e2653dac4520))
 * bug fix  **select,tree-select:** not hide search if options filtered (#DS-4713) ([#1473](https://github.com/koobiq/angular-components/issues/1473)) ([2ab8c5c](https://github.com/koobiq/angular-components/commit/2ab8c5cf10271a5d6502df54a9701f6d026cf7c0))
 * bug fix  stackblitz angular version ([#1467](https://github.com/koobiq/angular-components/issues/1467)) ([513f0d5](https://github.com/koobiq/angular-components/commit/513f0d526b90629d6b466326fb0f61a2d3765368))
 * bug fix  **tree:** remove icon rotation from KbqTreeNodeToggleDirective (#DS-4888) ([#1482](https://github.com/koobiq/angular-components/issues/1482)) ([d4134cc](https://github.com/koobiq/angular-components/commit/d4134ccdde5c1a15a305d4548a8b3a7ee41705f0))
 * feature  adopted new palette (#DS-4739) ([#1455](https://github.com/koobiq/angular-components/issues/1455)) ([0787063](https://github.com/koobiq/angular-components/commit/0787063a25bc1d8e17f8f68518188535c871d616))
 * feature  **autocomplete:** added `KbqAutocompleteFooter`  directive (#DS-4874) ([#1478](https://github.com/koobiq/angular-components/issues/1478)) ([77a08f3](https://github.com/koobiq/angular-components/commit/77a08f37a2a905ae2597261e3f91f7ef9460ce21))
 * feature  **checkbox,toggle:** added `clickAction` input (#DS-4654) ([#1447](https://github.com/koobiq/angular-components/issues/1447)) ([ca4d8c9](https://github.com/koobiq/angular-components/commit/ca4d8c98d2dfabacdd66f7d5c070be702e3d2f45))
 * feature  **code-block:** subscribe to hover events based on `hideTabs` (#DS-4786) ([#1449](https://github.com/koobiq/angular-components/issues/1449)) ([75d9fa5](https://github.com/koobiq/angular-components/commit/75d9fa53fe17b3cf017dd069b6ff4f998d70bd2a))
 * feature  **core:** added `ShowRequiredOnSubmitErrorStateMatcher` (#DS-4768) ([#1463](https://github.com/koobiq/angular-components/issues/1463)) ([51639b7](https://github.com/koobiq/angular-components/commit/51639b72caf6a322bd319793f058ca88fc67a9c3))
 * feature  **core:** updated label padding for horizontal forms (#DS-4754) ([#1433](https://github.com/koobiq/angular-components/issues/1433)) ([cf95cf3](https://github.com/koobiq/angular-components/commit/cf95cf3acf6d776de25a8fa0f87561e87500dde8))
 * feature  **filter-bar, search-expandable:** added properties (#DS-4872) ([#1475](https://github.com/koobiq/angular-components/issues/1475)) ([a2d01b8](https://github.com/koobiq/angular-components/commit/a2d01b8fa5c16bc11e498928c2311af26ed17281))
 * feature  **form-field:** added `horizontal` input (#DS-2913) ([#1481](https://github.com/koobiq/angular-components/issues/1481)) ([8543196](https://github.com/koobiq/angular-components/commit/85431968060f71373646fcbc0d772d908ea565de))
 * feature  **inline-edit:** handle multiple form-fields & example #DS-4469) ([#1431](https://github.com/koobiq/angular-components/issues/1431)) ([2ea7c67](https://github.com/koobiq/angular-components/commit/2ea7c6716af68685fd3444a5e0c99f8280c2a8d7))
 * feature  **loader-overlay:** add card blend type (#DS-3474) ([#1477](https://github.com/koobiq/angular-components/issues/1477)) ([5dee4cc](https://github.com/koobiq/angular-components/commit/5dee4cc334c8101127785877e90e5a8fdfe424e9))
 * feature  **select, popover, dropdown:** scrolling and layering (#DS-4749) ([#1442](https://github.com/koobiq/angular-components/issues/1442)) ([eeaa5f9](https://github.com/koobiq/angular-components/commit/eeaa5f9421115a72115aafdc89246bad926c2996))
 * feature  **select:** added loading state (#DS-3134) ([#1432](https://github.com/koobiq/angular-components/issues/1432)) ([12ee2cf](https://github.com/koobiq/angular-components/commit/12ee2cfa19763cac6b479b0bbfde27d1b9ff916d))
 * feature  **sidepanel:** add injector for custom component (#DS-3480) ([#1480](https://github.com/koobiq/angular-components/issues/1480)) ([da6fc0a](https://github.com/koobiq/angular-components/commit/da6fc0af7d81a64d3dc217674649e901df84185d))
 * feature  **skeleton:** added `kbqSkeleton` directive (#DS-4702) ([#1490](https://github.com/koobiq/angular-components/issues/1490)) ([8745690](https://github.com/koobiq/angular-components/commit/874569046e24fd862fd427f74b3032fdc1addb1a))
 * feature  **tooltip:** added ignoreTooltipPointerEvents (#DS-4729) ([#1437](https://github.com/koobiq/angular-components/issues/1437)) ([695c258](https://github.com/koobiq/angular-components/commit/695c25843fb58eee1f078e8f08189f310acc2c92))
 * feature  **tooltip:** tooltip for disabled component (#DS-4825) ([#1435](https://github.com/koobiq/angular-components/issues/1435)) ([39fdc38](https://github.com/koobiq/angular-components/commit/39fdc384fe7bdf2948d6af0367715a324bf25136))

# 19.5.0 (2026-03-19)

### Koobiq

 * bug fix  **checkbox:** increase icon selector specificity for default state (#DS-4804) ([#1423](https://github.com/koobiq/angular-components/issues/1423)) ([d5d09ff](https://github.com/koobiq/angular-components/commit/d5d09ff8f8100312c1eab29efb519d9d3b8f397b))
 * bug fix  **code-block:** overflow-wrap for `softWrap` mode (#DS-3032) ([#1409](https://github.com/koobiq/angular-components/issues/1409)) ([f19dfa5](https://github.com/koobiq/angular-components/commit/f19dfa5e2d659898ae72915b4c19d7f7ca55634d))
 * bug fix  **code-block:** prevent action buttons text overlap (#DS-4738) ([#1411](https://github.com/koobiq/angular-components/issues/1411)) ([9536bb1](https://github.com/koobiq/angular-components/commit/9536bb14d35565fce565539dd22625ee47173b2f))
 * bug fix  **docs:** markdown renderer, bump `marked` to v17 (#DS-3436) ([#1383](https://github.com/koobiq/angular-components/issues/1383)) ([60548de](https://github.com/koobiq/angular-components/commit/60548de642c8f0026ffcd9e796b87ee3c20ee339))
 * bug fix  **filter-bar:** layout for date pipe (#DS-4069) ([#1399](https://github.com/koobiq/angular-components/issues/1399)) ([f416370](https://github.com/koobiq/angular-components/commit/f4163701699045d10a712b32412a320d5f893d55))
 * bug fix  **form-field:** background-color for input in select, tree-select and dropdown (#DS-4725) ([#1398](https://github.com/koobiq/angular-components/issues/1398)) ([c494bdd](https://github.com/koobiq/angular-components/commit/c494bdd7d4e591b4d4c0c90d669e2e5bddb1e74e))
 * bug fix  **input:** block stepper on disabled (#DS-4723) ([#1380](https://github.com/koobiq/angular-components/issues/1380)) ([e5e4cf4](https://github.com/koobiq/angular-components/commit/e5e4cf49a2d077c8e390e4856e2814e6ae45c0a6))
 * bug fix  **link:** multiline hit area gap, underline (#DS-3562, #DS-4778) ([#1418](https://github.com/koobiq/angular-components/issues/1418)) ([50f181f](https://github.com/koobiq/angular-components/commit/50f181f0d8e609b28ecae93107468d02a5fc24de))
 * bug fix  **navbar:** update tooltip when collapsed text changed (#DS-4275) ([#1402](https://github.com/koobiq/angular-components/issues/1402)) ([0ccb35e](https://github.com/koobiq/angular-components/commit/0ccb35edccfca2f617ecb2950fa51e3b6f9df3a7))
 * bug fix  **popover:** delete classes after closing (#DS-4756) ([#1413](https://github.com/koobiq/angular-components/issues/1413)) ([3dc70e9](https://github.com/koobiq/angular-components/commit/3dc70e98ed9698fda0f75f5d5ce8a7ae99a6b646))
 * bug fix  relative import in common.d.ts ([c65a29d](https://github.com/koobiq/angular-components/commit/c65a29d59952936b0f30232b9dbb3706a8d1d5b0))
 * bug fix  **search-expandable:** don't use [disabled] with formControl (#DS-4690) ([#1416](https://github.com/koobiq/angular-components/issues/1416)) ([2c09660](https://github.com/koobiq/angular-components/commit/2c0966032e5ea8d58c692aaeb8376334d334ad05))
 * bug fix  **select, tree-select, dropdown:** focus state for the option (#DS-4631) ([#1425](https://github.com/koobiq/angular-components/issues/1425)) ([61b647e](https://github.com/koobiq/angular-components/commit/61b647ec50e3b76361a271ca030d3e40db85b06f))
 * bug fix  **skeleton:** sync animation for multiple skeletons (#DS-4700) ([#1407](https://github.com/koobiq/angular-components/issues/1407)) ([a04e965](https://github.com/koobiq/angular-components/commit/a04e9654e564a297c6ddcc12c33cd8c8133e25d2))
 * bug fix  **tabs:** custom tab label display (#DS-4706) ([#1404](https://github.com/koobiq/angular-components/issues/1404)) ([5865002](https://github.com/koobiq/angular-components/commit/58650025eab00ad7cd4a0ad49fe2b76977989188))
 * bug fix  **tags:** `onPaste` tags splitting by separators (#DS-4711) ([#1397](https://github.com/koobiq/angular-components/issues/1397)) ([a4be2f4](https://github.com/koobiq/angular-components/commit/a4be2f4713d3613a86f29a676ad31008d169704f))
 * bug fix  **textarea, input, select, tree-select, tags:** incorrect status for async validators (#DS-4760) ([#1415](https://github.com/koobiq/angular-components/issues/1415)) ([0939775](https://github.com/koobiq/angular-components/commit/0939775177d5f8e5ca9bf6527114c144fd86492e))
 * bug fix  **tooltip:** don't use arrows by default (#DS-4731) ([#1410](https://github.com/koobiq/angular-components/issues/1410)) ([624115a](https://github.com/koobiq/angular-components/commit/624115ae1574afe835a869bb782dc7e72322af80))
 * feature  **accordion:** added state saving (#DS-3197) ([#1389](https://github.com/koobiq/angular-components/issues/1389)) ([3cbdece](https://github.com/koobiq/angular-components/commit/3cbdece6b8e75fb09fd24c61d324dbc8213a03ac))
 * feature  added clamped list primitive & examples (#DS-3381) ([#1400](https://github.com/koobiq/angular-components/issues/1400)) ([6e77413](https://github.com/koobiq/angular-components/commit/6e77413c3677afd5781cb69d90aac36a9550cf91))
 * feature  **inline-edit:** align with origin resize (#DS-4691) ([#1382](https://github.com/koobiq/angular-components/issues/1382)) ([81f5610](https://github.com/koobiq/angular-components/commit/81f5610041c5af16f4a5d1f4fc8ffca40c100af8))
 * feature  **modal,sidepanel:** prevent multiple backdrops for nested panels (#DS-4539) ([#1379](https://github.com/koobiq/angular-components/issues/1379)) ([7c3b724](https://github.com/koobiq/angular-components/commit/7c3b724632eb166ac30651221155b81268fd3970))
 * feature  **overflow-items:** added wrap mode & upd examples (#DS-3381) ([#1385](https://github.com/koobiq/angular-components/issues/1385)) ([1ddf45f](https://github.com/koobiq/angular-components/commit/1ddf45fd2a8e712374c4a4a59e0c524a0f085c4e))
 * feature  **tooltip:** show for MouseEvent (#DS-3123) ([#1420](https://github.com/koobiq/angular-components/issues/1420)) ([0d469de](https://github.com/koobiq/angular-components/commit/0d469dec1d97fa4c104f0b2df0272e1c737b8cb1))

## 19.4.1 (2026-02-20)

### Koobiq

 * bug fix  **styles:** revert "use .kbq-progress only for buttons" (#DS-4355) ([#1377](https://github.com/koobiq/angular-components/issues/1377)) ([ca7e71d](https://github.com/koobiq/angular-components/commit/ca7e71d579f27f150f0aa78da58995b1cd7be567))

# 19.4.0 (2026-02-19)

### Koobiq

 * bug fix  **core:** escape HTML in `KbqHighlightPipe` (#DS-4692) ([#1364](https://github.com/koobiq/angular-components/issues/1364)) ([be1b2cc](https://github.com/koobiq/angular-components/commit/be1b2cce7d7e289f436891a224e1c7fd5ff4851d))
 * bug fix  **docs:** sort structure components alphabetically by name (#DS-2882) ([#1359](https://github.com/koobiq/angular-components/issues/1359)) ([b9f19ee](https://github.com/koobiq/angular-components/commit/b9f19ee4a9198129b87179f07c2bc8aaa84f89ac))
 * bug fix  **form-field:** inner focus frame (#DS-4671) ([#1373](https://github.com/koobiq/angular-components/issues/1373)) ([6ff026a](https://github.com/koobiq/angular-components/commit/6ff026aaa651dc134b0d21ac0f958e76c8785349))
 * bug fix  **icon:** disabled state for icon-button (#DS-4625) ([#1363](https://github.com/koobiq/angular-components/issues/1363)) ([6df0eb3](https://github.com/koobiq/angular-components/commit/6df0eb3688594b59821a00a4f06aed9b09901c5b))
 * bug fix  **inline-edit:** aligned vertical paddings (#DS-4656) ([#1366](https://github.com/koobiq/angular-components/issues/1366)) ([8a78100](https://github.com/koobiq/angular-components/commit/8a78100c1b0fbc5ac41e67436ae8710aa03c32bd))
 * bug fix  **input:** borders appear when autofilling (#DS-4667) ([#1357](https://github.com/koobiq/angular-components/issues/1357)) ([7e08e93](https://github.com/koobiq/angular-components/commit/7e08e937fe5c351832086d7ec92fefbdda2db20c))
 * bug fix  **list:** focus state after closing (#DS-4673) ([#1362](https://github.com/koobiq/angular-components/issues/1362)) ([30f1097](https://github.com/koobiq/angular-components/commit/30f1097bdd0c11f0fefae97c503f092c273d8bae))
 * bug fix  **list:** selected value is reset when scrolling (virtual scroll) (#DS-4670) ([#1361](https://github.com/koobiq/angular-components/issues/1361)) ([aba0f9d](https://github.com/koobiq/angular-components/commit/aba0f9d72be9bdf315e1a784c326d0a61e5a2c45))
 * bug fix  **search-expandable:** added control states at the input (#DS-4680) ([#1367](https://github.com/koobiq/angular-components/issues/1367)) ([17d827e](https://github.com/koobiq/angular-components/commit/17d827e67e568b4e126aefb738cc04df718a0f03))
 * bug fix  **search-expandable:** added disabled state (#DS-4690) ([#1368](https://github.com/koobiq/angular-components/issues/1368)) ([e0180d4](https://github.com/koobiq/angular-components/commit/e0180d40ec4d2bf33e14ae2949a53c7b1ee4666d))
 * bug fix  **select:** return focus on search with virtual scroll (#DS-4637) ([#1360](https://github.com/koobiq/angular-components/issues/1360)) ([ba1c3d9](https://github.com/koobiq/angular-components/commit/ba1c3d92ebe6b76cdf7cc209c6fe78a9069ff4d3))
 * bug fix  **tags:** add emitOnTagChanges to control change emissions (#DS-4634) ([#1372](https://github.com/koobiq/angular-components/issues/1372)) ([9a52306](https://github.com/koobiq/angular-components/commit/9a52306fd8600a3f19606be05afa7756e63072be))
 * bug fix  **tags:** filter on paste (#DS-4611) ([#1374](https://github.com/koobiq/angular-components/issues/1374)) ([f536ff0](https://github.com/koobiq/angular-components/commit/f536ff064e5780dad996649bd0b1a4640790702e))
 * bug fix  **tags:** focusout on editing tag click (#DS-4677) ([#1356](https://github.com/koobiq/angular-components/issues/1356)) ([909a7ac](https://github.com/koobiq/angular-components/commit/909a7ac108ab13feaebe7d155917b56c823664b2))
 * feature  **docs:** generate stackblitz package.json/angular.json dynamically (#DS-3650) ([#1358](https://github.com/koobiq/angular-components/issues/1358)) ([482224c](https://github.com/koobiq/angular-components/commit/482224c1abdd08929129690dde239996cbc4886d))
 * feature  **inline-edit:** updated interface with controls with panel (#DS-4181) ([#1370](https://github.com/koobiq/angular-components/issues/1370)) ([d2aa6b9](https://github.com/koobiq/angular-components/commit/d2aa6b9ca6fcd187c6ea7b4ebdc42416ad33509d))
 * feature  **sidepanel:** redesign (#DS-4537) ([#1349](https://github.com/koobiq/angular-components/issues/1349)) ([724944c](https://github.com/koobiq/angular-components/commit/724944c5c722a346d50ae01f620bcf461bfceb7f))

# 19.3.0 (2026-02-06)

### Koobiq

 * bug fix  missing peerDependencies and installation guide (#DS-4550) ([#1355](https://github.com/koobiq/angular-components/issues/1355)) ([6f55178](https://github.com/koobiq/angular-components/commit/6f55178e1eaf78155d6f3d21587c1a3d024dbc96))
 * bug fix  **datepicker:** popup position (#DS-4619) ([#1326](https://github.com/koobiq/angular-components/issues/1326)) ([f20c81d](https://github.com/koobiq/angular-components/commit/f20c81dd4391f2bed4b575fbae31583fd240aae4))
 * bug fix  **docs:** initial theme (#DS-4666) ([#1350](https://github.com/koobiq/angular-components/issues/1350)) ([2a37644](https://github.com/koobiq/angular-components/commit/2a37644e6a54a98dd7d4d877b502fbf6bad4bd64))
 * bug fix  **docs:** stackblitz angular version (#DS-4640) ([#1325](https://github.com/koobiq/angular-components/issues/1325)) ([4336a10](https://github.com/koobiq/angular-components/commit/4336a10fbb573133106750841a191640b2f51124))
 * bug fix  **docs:** sync stackblitz package versions (#DS-4550) ([#1353](https://github.com/koobiq/angular-components/issues/1353)) ([2126039](https://github.com/koobiq/angular-components/commit/2126039e7cdc1777bce88a7ad676ac45c61db478))
 * bug fix  **dropdown:** don't overlay trigger if dropdown isn't fit (#DS-4505) ([#1335](https://github.com/koobiq/angular-components/issues/1335)) ([6745d85](https://github.com/koobiq/angular-components/commit/6745d85b49995ddbb6089972ad43ecc01c99fbf7))
 * bug fix  **filter-bar:** select children using search (#DS-4613) ([#1328](https://github.com/koobiq/angular-components/issues/1328)) ([b34360c](https://github.com/koobiq/angular-components/commit/b34360c0344c9f7996c994780b695bf4be72c435))
 * bug fix  **inline-edit:** removed text flick on mode change (#DS-4360) ([#1333](https://github.com/koobiq/angular-components/issues/1333)) ([68e2a0d](https://github.com/koobiq/angular-components/commit/68e2a0d0cc639b551a08d40a806ccf761e0266b0))
 * bug fix  **popover:** inverted background of close button without header (#DS-3185) ([#1323](https://github.com/koobiq/angular-components/issues/1323)) ([cad48c4](https://github.com/koobiq/angular-components/commit/cad48c432eff28b52a27812ebb40aa53665b55cb))
 * bug fix  **select:** color for disabled state (#DS-4574) ([#1330](https://github.com/koobiq/angular-components/issues/1330)) ([2360305](https://github.com/koobiq/angular-components/commit/236030575b77a54595bfbbe2f4899668fc336583))
 * bug fix  **select:** scrollBar jumps in select with virtual scrolling (#DS-4621) ([#1354](https://github.com/koobiq/angular-components/issues/1354)) ([ad63391](https://github.com/koobiq/angular-components/commit/ad633918334562db7b8d76783d717cdf49dee6df))
 * bug fix  **tags:** double focus when editing (#DS-4321) ([#1324](https://github.com/koobiq/angular-components/issues/1324)) ([c77aad7](https://github.com/koobiq/angular-components/commit/c77aad79c0cb8fe112bb7237e3b1c3ea3bbaacb6))
 * bug fix  **tree, tree-select:** selection nested on CTRL+A (#DS-4610) ([#1336](https://github.com/koobiq/angular-components/issues/1336)) ([54d63bf](https://github.com/koobiq/angular-components/commit/54d63bfc7ed0a169b8ffadb4f6f03838a26f1e2b))
 * feature  **file-upload:** added dropzone area (#DS-2356) ([#1299](https://github.com/koobiq/angular-components/issues/1299)) ([9590535](https://github.com/koobiq/angular-components/commit/9590535e32d380ba26a9bcb57bd12362628b3404))
 * feature  **skeleton:** added KbqSkeletonModule (#DS-3647) ([#1345](https://github.com/koobiq/angular-components/issues/1345)) ([c100ccb](https://github.com/koobiq/angular-components/commit/c100ccbc9bf9e99bdcf24a22fae40b7ae9d27304))

# 19.2.0 (2026-01-23)

### Koobiq

 * bug fix  **dropdown:** removed horizontal scroll ([#1298](https://github.com/koobiq/angular-components/issues/1298)) ([645e114](https://github.com/koobiq/angular-components/commit/645e1143e7ff37d6efaff36539c814513df38325))
 * bug fix  **filter-bar:** restore focus after closing (#DS-4187) ([#1300](https://github.com/koobiq/angular-components/issues/1300)) ([a5722ee](https://github.com/koobiq/angular-components/commit/a5722ee5eb45ca894942e07b475fc9b37d10184d))
 * bug fix  **navbar:** navbar-brand missing top padding (#DS-4607) ([#1293](https://github.com/koobiq/angular-components/issues/1293)) ([c5c1a45](https://github.com/koobiq/angular-components/commit/c5c1a45fbbafcb50e8e9da4aadd9f4b59e6f01b2))
 * bug fix  **styles:** use .kbq-progress only for buttons (#DS-4355) ([#1295](https://github.com/koobiq/angular-components/issues/1295)) ([cbe7bf9](https://github.com/koobiq/angular-components/commit/cbe7bf9a92365c888c052b1c2bddca8438b894ed))
 * feature  **app-switcher:** added iconSrc (#DS-4580) ([#1292](https://github.com/koobiq/angular-components/issues/1292)) ([85ca4f8](https://github.com/koobiq/angular-components/commit/85ca4f8bee1dfb7e944c2feb04322172071980a9))
 * feature  **file-upload:** redesign (#DS-3858) ([#1210](https://github.com/koobiq/angular-components/issues/1210)) ([c45aace](https://github.com/koobiq/angular-components/commit/c45aaceb1947ad92fb4fb9c84fff2da9c9f6437d))
 * feature  **input:** always-on password-toggle (#DS-4288) ([#1301](https://github.com/koobiq/angular-components/issues/1301)) ([e29ba2d](https://github.com/koobiq/angular-components/commit/e29ba2dcf1e4a6f1b525688bf7e8008561a583dc))

# 19.1.0 (2026-01-16)

### Koobiq

 * bug fix  **app-switcher:** simplify operating modes (#DS-4579) ([#1273](https://github.com/koobiq/angular-components/issues/1273)) ([08bd6cb](https://github.com/koobiq/angular-components/commit/08bd6cb5d03bd4211036850b8ce44e663b593c65))
 * bug fix  **checkbox:** unnecessary padding (#DS-4564) ([#1276](https://github.com/koobiq/angular-components/issues/1276)) ([3a753aa](https://github.com/koobiq/angular-components/commit/3a753aadcf024cf8d67d1153e48d9c4d5480115d))
 * bug fix  **filter-bar:** don' t close if all options are selected (#DS-4530) ([#1257](https://github.com/koobiq/angular-components/issues/1257)) ([0a6f73b](https://github.com/koobiq/angular-components/commit/0a6f73bba062fb5a2263c7d46cdb391b2cd26ad3))
 * bug fix  **loader-overlay:** removed extra margin when no text (#DS-4567) ([#1279](https://github.com/koobiq/angular-components/issues/1279)) ([50a78e6](https://github.com/koobiq/angular-components/commit/50a78e6055aa524162f624d0e8c51e9f1ab9b130))
 * bug fix  **progress-spinner:** overflow scroll (#DS-4606) ([#1283](https://github.com/koobiq/angular-components/issues/1283)) ([7ecc142](https://github.com/koobiq/angular-components/commit/7ecc1426d198a0129cc5aaf01ec636fb26cdaaaa))
 * bug fix  **select:** selected item is't displayed correctly with virtual scrolling. (#DS-4612) ([#1281](https://github.com/koobiq/angular-components/issues/1281)) ([ebfaea9](https://github.com/koobiq/angular-components/commit/ebfaea931ca2ad42f8e33a03ade37c42ec859e46))
 * bug fix  **timepicker:** proper usage without FormsModule (#DS-4561) ([#1277](https://github.com/koobiq/angular-components/issues/1277)) ([af66adf](https://github.com/koobiq/angular-components/commit/af66adf696a37173f3f39a3b6d10742a09833c63))
 * bug fix  **title:** not displayed if 1-2 characters don't fit (#DS-4466) ([#1259](https://github.com/koobiq/angular-components/issues/1259)) ([6d8c5ae](https://github.com/koobiq/angular-components/commit/6d8c5ae6095c32250f6accd6ccb908b6870bf379))
 * bug fix  **tooltip, popover:** shadow for dark theme (#DS-4541) ([#1286](https://github.com/koobiq/angular-components/issues/1286)) ([d150109](https://github.com/koobiq/angular-components/commit/d1501099e3a5b280b07ad9bd24f8780d023e8622))
 * feature  **progress-spinner:** added contrast, contrast-fade colors support (#DS-4583) ([#1285](https://github.com/koobiq/angular-components/issues/1285)) ([fec9db9](https://github.com/koobiq/angular-components/commit/fec9db9a92c99137d7f04766dd713a30d3bf0405))

# 19.0.0 (2025-12-26)

### Koobiq

 *   feat!: applied updated icon names (#DS-4461) (#1190) ([f81399b](https://github.com/koobiq/angular-components/commit/f81399b63bc6995eee38c23933fee81a542b5fc8))
 * bug fix  **code-block:** actionbar blocks scroll (#DS-4544) ([#1238](https://github.com/koobiq/angular-components/issues/1238)) ([ca95199](https://github.com/koobiq/angular-components/commit/ca9519909cb69f2ba6972f6184fd023b5952f3db))
 * bug fix  **docs:** tokens optimization (#DS-3117) ([#1184](https://github.com/koobiq/angular-components/issues/1184)) ([a92af5b](https://github.com/koobiq/angular-components/commit/a92af5bcb89cfbec9a7157f29ea1d8e7fefdd020))
 * bug fix  **dropdown:** aligned visibility on small viewport (#DS-4460) ([#1247](https://github.com/koobiq/angular-components/issues/1247)) ([b537898](https://github.com/koobiq/angular-components/commit/b5378980685f1e4d0ba351a0883eb5672c68a5cd))
 * bug fix  **dropdown:** disable flexible dimensions (#DS-4504) ([#1176](https://github.com/koobiq/angular-components/issues/1176)) ([4c00fc1](https://github.com/koobiq/angular-components/commit/4c00fc1789cd27cd168c1568a8eaac6253bb8701))
 * bug fix  **filter-bar:** preventDefault for enter key in date and datetime pipes (#DS-4532) ([#1209](https://github.com/koobiq/angular-components/issues/1209)) ([ea83235](https://github.com/koobiq/angular-components/commit/ea832350da044bb5d351c46f3f445cd29a00fb7e))
 * bug fix  **input:** handle fraction part properly (#DS-4514) ([#1166](https://github.com/koobiq/angular-components/issues/1166)) ([a337e72](https://github.com/koobiq/angular-components/commit/a337e72d0da83ecef53844f84889f1df36a2a2a1))
 * bug fix  **input:** input-number mark touched on blur (#DS-4546) ([#1194](https://github.com/koobiq/angular-components/issues/1194)) ([fbdda60](https://github.com/koobiq/angular-components/commit/fbdda608555893369dc619733d9bce89f3027f77))
 * bug fix  **navbar-ic:** deprecated (#DS-4540) ([#1191](https://github.com/koobiq/angular-components/issues/1191)) ([ed8ad59](https://github.com/koobiq/angular-components/commit/ed8ad5907fa7a2015260c3b0a0fee9103ae0cf84))
 * bug fix  **progress-spinner:** scrollbar shows because of spinner overflow (#DS-4565) ([#1212](https://github.com/koobiq/angular-components/issues/1212)) ([204efbf](https://github.com/koobiq/angular-components/commit/204efbfa2be37e3866ef7e78f6dc67747a42f9a9))
 * bug fix  **select, tree-select:** by default, resize events are not used (#DS-4253) ([#1198](https://github.com/koobiq/angular-components/issues/1198)) ([02e6229](https://github.com/koobiq/angular-components/commit/02e6229e42f6616a9ccae3290bfc7b0c00ad995c))
 * bug fix  **select:** added shift + click (#DS-4234) ([#1211](https://github.com/koobiq/angular-components/issues/1211)) ([c2d6cf7](https://github.com/koobiq/angular-components/commit/c2d6cf7ad264d4f4c55e0e6c6d9cd2f443949c73))
 * bug fix  **timepicker:** error state matcher (#DS-4251) ([#1195](https://github.com/koobiq/angular-components/issues/1195)) ([c509a3a](https://github.com/koobiq/angular-components/commit/c509a3aae69f5d9e32d9e0bd8f5be2cdf9387c29))
 * bug fix  **title:** vertical overflown (#DS-4517) ([#1174](https://github.com/koobiq/angular-components/issues/1174)) ([d91a911](https://github.com/koobiq/angular-components/commit/d91a9110a9d0e125beafead22e1e152744d053f4))
 * bug fix  **tree-select:** focus kbqSelectSearch after open (#DS-3253) ([#1199](https://github.com/koobiq/angular-components/issues/1199)) ([3c7d19f](https://github.com/koobiq/angular-components/commit/3c7d19f5053fcf9afec038d484eaf180d807af1e))
 * feature  **accordion:** added e2e tests (#DS-4396) ([#1180](https://github.com/koobiq/angular-components/issues/1180)) ([fc19182](https://github.com/koobiq/angular-components/commit/fc191829209daf5aeeea34eff7b57c4e0097a58b))
 * feature  **alert:** added screenshot tests (#DS-4438) ([#1173](https://github.com/koobiq/angular-components/issues/1173)) ([a55263b](https://github.com/koobiq/angular-components/commit/a55263b008ebe4c23025af93adee1431006e9eef))
 * feature  angular 19 (#DS-3782) ([#1143](https://github.com/koobiq/angular-components/issues/1143)) ([fa1483c](https://github.com/koobiq/angular-components/commit/fa1483c94d5d06ece13693b59f9c0405d5aa8bfb))
 * feature  **app-switcher:** added e2e tests (#DS-4397) ([#1185](https://github.com/koobiq/angular-components/issues/1185)) ([8ac0050](https://github.com/koobiq/angular-components/commit/8ac0050bb42e18d36d301cf75a6149be4bdfead4))
 * feature  **breadcrumbs:** added screenshot tests (#DS-4439) ([#1175](https://github.com/koobiq/angular-components/issues/1175)) ([2cc78c6](https://github.com/koobiq/angular-components/commit/2cc78c6b72750eeedfd3cf38e914e8aba2a61cdd))
 * feature  **button-toggle:** added e2e tests (#DS-4398) ([#1178](https://github.com/koobiq/angular-components/issues/1178)) ([250ed13](https://github.com/koobiq/angular-components/commit/250ed1360182b84ba4499fc8f71bd7ed82b8844e))
 * feature  **clamped-text:** added screenshot tests (#DS-4440) ([#1177](https://github.com/koobiq/angular-components/issues/1177)) ([50c2c26](https://github.com/koobiq/angular-components/commit/50c2c26c32e936b3e8fee9ac7e057e0f1d4be3ea))
 * feature  **core:** added KbqEnumValues (#DS-4435) ([#1187](https://github.com/koobiq/angular-components/issues/1187)) ([d1f5b02](https://github.com/koobiq/angular-components/commit/d1f5b02693147860d8095d6d3e42ab90c7585455))
 * feature  **datepicker:** added e2e tests (#DS-4399) ([#1182](https://github.com/koobiq/angular-components/issues/1182)) ([58e9ee8](https://github.com/koobiq/angular-components/commit/58e9ee8fca506d429060de8c91ceee3728f13b36))
 * feature  **divider:** added e2e tests (#DS-4441) ([#1179](https://github.com/koobiq/angular-components/issues/1179)) ([26ed568](https://github.com/koobiq/angular-components/commit/26ed5684ea10169ccd4e1921be21fa631e7a1347))
 * feature  **empty-state:** added e2e tests (#DS-4442) ([#1181](https://github.com/koobiq/angular-components/issues/1181)) ([0b374c1](https://github.com/koobiq/angular-components/commit/0b374c1295870bf289f960c0bb1a5c9a47ceb163))
 * feature  **file-upload:** added primitives (#DS-3748) ([#1189](https://github.com/koobiq/angular-components/issues/1189)) ([ddbcacb](https://github.com/koobiq/angular-components/commit/ddbcacb1575417412f8e95eff8c316a1cec514d1))
 * feature  **filter-bar:** added e2e tests (#DS-4400) ([#1186](https://github.com/koobiq/angular-components/issues/1186)) ([b0a7ae5](https://github.com/koobiq/angular-components/commit/b0a7ae5b79d9aac196ea839ffe79b0522e4045a2))
 * feature  **filter-bar:** added onSearchTimeout and emitValueByEnter (#DS-4463, #DS-4464) ([#1188](https://github.com/koobiq/angular-components/issues/1188)) ([dbc55ba](https://github.com/koobiq/angular-components/commit/dbc55baf8e8d2c3c6c5871902f9aadf3431e389f))
 * feature  **select, tree-select:** use '+' instead of 'еще' (#DS-4085) ([#1193](https://github.com/koobiq/angular-components/issues/1193)) ([3058a82](https://github.com/koobiq/angular-components/commit/3058a824edcb6347e2777b6cc4c99dc958dbd80b))

# 18.38.0 (2025-12-02)

### Koobiq

 * bug fix  design-tokens urls for sitemap (#DS-4301) ([#1159](https://github.com/koobiq/angular-components/issues/1159)) ([3396b42](https://github.com/koobiq/angular-components/commit/3396b423ca49334e8550f553073e3d4745f21997))
 * feature  **navbar:** new design (#DS-4332) ([#1136](https://github.com/koobiq/angular-components/issues/1136)) ([2169a18](https://github.com/koobiq/angular-components/commit/2169a18bb61b29610eee1af210c410c18e9e76ad))
 * feature  **popover, notification-center:** added 'stickToWindow' (#DS-3621) ([#1109](https://github.com/koobiq/angular-components/issues/1109)) ([1ba2f57](https://github.com/koobiq/angular-components/commit/1ba2f573e3a33b8c1ce5f7f3ed70a862c68c5c01))

# 18.37.0 (2025-12-02)

### Koobiq

 * bug fix  **breadcrumbs:** removed invalid layout (#DS-4180) ([#1086](https://github.com/koobiq/angular-components/issues/1086)) ([b391c5b](https://github.com/koobiq/angular-components/commit/b391c5b7e4b725e5212b1aaed31dd6076a982d49))
 * bug fix  **common:** delete unused locales (#DS-4331) ([#1090](https://github.com/koobiq/angular-components/issues/1090)) ([004339b](https://github.com/koobiq/angular-components/commit/004339b47f7460e2ac8b36b67af37d7f342bce0b))
 * bug fix  **docs,inline-edit:** added editable-header overflow (#DS-4351) ([#1130](https://github.com/koobiq/angular-components/issues/1130)) ([77006c3](https://github.com/koobiq/angular-components/commit/77006c3b576009ccc7a10ea83587879bb4cf01d4))
 * bug fix  **docs:** sidenav options to links (#DS-4336) ([#1141](https://github.com/koobiq/angular-components/issues/1141)) ([277a728](https://github.com/koobiq/angular-components/commit/277a72818eec6663bc3d676e0f23b35a4f7dcc11))
 * bug fix  **docs:** undefined docsearch data attr ([#1117](https://github.com/koobiq/angular-components/issues/1117)) ([5202a8d](https://github.com/koobiq/angular-components/commit/5202a8d5662d797a76a25ed0710cf679e9b19846))
 * bug fix  expanded active area for items (#DS-3492) ([#1077](https://github.com/koobiq/angular-components/issues/1077)) ([36958b0](https://github.com/koobiq/angular-components/commit/36958b0ab8e00b3b1e87ec79929e0dbcc8897069))
 * bug fix  **file-upload:** referenceError to File in SSR (#DS-4358) ([#1126](https://github.com/koobiq/angular-components/issues/1126)) ([8dbf871](https://github.com/koobiq/angular-components/commit/8dbf8712f82e04ccd4fb6b7b90146f94d7ef2306))
 * bug fix  **filter-bar:** control states when saving filter (#DS-4186) ([#1073](https://github.com/koobiq/angular-components/issues/1073)) ([644898f](https://github.com/koobiq/angular-components/commit/644898f813f3de92ef5068530a156397f28e9ef8))
 * bug fix  **filter-bar:** localization (#DS-4077) ([#1089](https://github.com/koobiq/angular-components/issues/1089)) ([6a7a584](https://github.com/koobiq/angular-components/commit/6a7a58459bea949c16df4749e026b7e784bbac6f))
 * bug fix  **filter-bar:** width of kbq-filter-search (#DS-4462) ([#1154](https://github.com/koobiq/angular-components/issues/1154)) ([6bd036d](https://github.com/koobiq/angular-components/commit/6bd036d45686a71e93ee3fd717ebfef566f0fcc3))
 * bug fix  **filter-bar:** width of pipe-date for locales (#DS-4459) ([#1155](https://github.com/koobiq/angular-components/issues/1155)) ([42b6e5f](https://github.com/koobiq/angular-components/commit/42b6e5ff9acfc73aab4faba6fa2d65e6b52b1dc2))
 * bug fix  **form-field:** aligned hints' margin,gap (#DS-4358) ([#1124](https://github.com/koobiq/angular-components/issues/1124)) ([60fa254](https://github.com/koobiq/angular-components/commit/60fa254fd39d65856393cadd68f68b36c33deb75))
 * bug fix  **input:** parsing and validation of fractional values (#DS-4474) ([#1148](https://github.com/koobiq/angular-components/issues/1148)) ([eb3bb50](https://github.com/koobiq/angular-components/commit/eb3bb50ea79aefa1c23e7c4bb106f69e89cb0ed6))
 * bug fix  **input:** paste negative number value properly (#DS-4507) ([#1157](https://github.com/koobiq/angular-components/issues/1157)) ([822869b](https://github.com/koobiq/angular-components/commit/822869b59fa6743eecf75043ba39ce7c52168345))
 * bug fix  **list, tree:** copying text using hotkeys (#DS-4362) ([#1131](https://github.com/koobiq/angular-components/issues/1131)) ([28623cd](https://github.com/koobiq/angular-components/commit/28623cd0428e4c2bb40fe90adb4c680a5b515e51))
 * bug fix  missed component class name 'kbq-' prefix (#DS-3753) ([#1116](https://github.com/koobiq/angular-components/issues/1116)) ([ccec766](https://github.com/koobiq/angular-components/commit/ccec766289e8a9016bc709738dffff8d7d454469))
 * bug fix  **modal,sidepanel:** content body top padding (#DS-2557) ([#1128](https://github.com/koobiq/angular-components/issues/1128)) ([2471875](https://github.com/koobiq/angular-components/commit/24718750f4a14a887a5cd06b89456180dab180fe))
 * bug fix  **navbar-ic:** prevent accidental panel openings (#DS-4198) ([#1085](https://github.com/koobiq/angular-components/issues/1085)) ([b6a66f5](https://github.com/koobiq/angular-components/commit/b6a66f50e780c38936cc8d722bc7ca5e4cee093e))
 * bug fix  **navbar,autocomplete:** use afterNextRender for event listeners for ssr support (#DS-3964) ([#1129](https://github.com/koobiq/angular-components/issues/1129)) ([4aa1066](https://github.com/koobiq/angular-components/commit/4aa1066a96c70f5003816df0d47527da1248ad18))
 * bug fix  **popover:** padding for arrow (#DS-3094) ([#1106](https://github.com/koobiq/angular-components/issues/1106)) ([e2d26da](https://github.com/koobiq/angular-components/commit/e2d26da16f7b8b8a1a9d85becee24e3cf87b6d16))
 * bug fix  **select, tree-select:** export required modules for the component (#DS-3606) ([#684](https://github.com/koobiq/angular-components/issues/684)) ([a3c8f68](https://github.com/koobiq/angular-components/commit/a3c8f68b2783cac2a8c2872dbdfb6f67c310fce1))
 * bug fix  **select:** keep focus on option after selection (#DS-4052) ([#1080](https://github.com/koobiq/angular-components/issues/1080)) ([bfde520](https://github.com/koobiq/angular-components/commit/bfde52071003b9ddba2fc3ed5c1768db192b4066))
 * bug fix  **split-button:** incorrect styles for one button (#DS-4312) ([#1101](https://github.com/koobiq/angular-components/issues/1101)) ([d73eafa](https://github.com/koobiq/angular-components/commit/d73eafa68e40a0ca2c41f7e8b3e5060b5ff6ff3b))
 * bug fix  **split-button:** technical debts (#DS-4225) ([#1114](https://github.com/koobiq/angular-components/issues/1114)) ([f8f75d5](https://github.com/koobiq/angular-components/commit/f8f75d5d2d040f695bb74992c4bbb76255b07f83))
 * bug fix  ssr compatibility (#DS-3964) ([#1108](https://github.com/koobiq/angular-components/issues/1108)) ([959c8c4](https://github.com/koobiq/angular-components/commit/959c8c4fd05fc2dea639257782313a8c76f26037))
 * bug fix  **tags:** deprecated multiple attribute (#DS-4224) ([#1081](https://github.com/koobiq/angular-components/issues/1081)) ([fc9d66e](https://github.com/koobiq/angular-components/commit/fc9d66e4559d4725a057dcf9d35b744eb8c73cb2))
 * bug fix  **tags:** focus behavior on remove and drop (#DS-4271) ([#1084](https://github.com/koobiq/angular-components/issues/1084)) ([7ebc0b9](https://github.com/koobiq/angular-components/commit/7ebc0b996dbe623b414359aea6fbafdc9a9abe2f))
 * bug fix  **tags:** focus kbqTagInput on click/focus (#DS-4345) ([#1102](https://github.com/koobiq/angular-components/issues/1102)) ([683d6eb](https://github.com/koobiq/angular-components/commit/683d6eb0614c7c7eead0b345d1fcf31d484723f7))
 * bug fix  **tags:** focus on SPACE keydown, default selection for single tag (#DS-4299) ([#1112](https://github.com/koobiq/angular-components/issues/1112)) ([00121d6](https://github.com/koobiq/angular-components/commit/00121d64570b8cc473ebf6595c9939ffa07fd011))
 * bug fix  **textarea:** resizer icon (#DS-4257) ([#1074](https://github.com/koobiq/angular-components/issues/1074)) ([210ae91](https://github.com/koobiq/angular-components/commit/210ae91b45a2b29f5a48018903487d2907f5a516))
 * bug fix  **title:** tooltip is not displayed (#DS-4292) ([#1100](https://github.com/koobiq/angular-components/issues/1100)) ([1f0dab8](https://github.com/koobiq/angular-components/commit/1f0dab8e90eb72aad07ffffc4095b4354824da4f))
 * bug fix  **toggle:** hint color in disabled state (#DS-4344) ([#1103](https://github.com/koobiq/angular-components/issues/1103)) ([b6fd734](https://github.com/koobiq/angular-components/commit/b6fd7340975ffc80c247003665e0f19c640bc667))
 * bug fix  **toggle:** layout based on label presence (#DS-4293) ([#1087](https://github.com/koobiq/angular-components/issues/1087)) ([dba768e](https://github.com/koobiq/angular-components/commit/dba768e4f5864fcc1d7cd76b0fd806ce5ce810eb))
 * bug fix  **tree-select:** ctrl+a doesn't work (#DS-4250) ([#1079](https://github.com/koobiq/angular-components/issues/1079)) ([989d288](https://github.com/koobiq/angular-components/commit/989d288b83bec72fe3fd2e01b4f99c10f5401708))
 * bug fix  **tree-select:** disable handlers for custom matcher (#DS-4304) ([#1107](https://github.com/koobiq/angular-components/issues/1107)) ([00e9d89](https://github.com/koobiq/angular-components/commit/00e9d895323da8507542ad8a19e1bec12fee89fd))
 * feature  added input-number stepper long-press (#DS-4082) ([#1083](https://github.com/koobiq/angular-components/issues/1083)) ([54013ec](https://github.com/koobiq/angular-components/commit/54013ec3ebb299b8c4ca71b0191264138ffa8df8))
 * feature  added KbqResizerModule (#DS-4056) ([#1144](https://github.com/koobiq/angular-components/issues/1144)) ([f6d642c](https://github.com/koobiq/angular-components/commit/f6d642c5626f4dcc35e197e8c0dacbcf9a2a03be))
 * feature  **breadcrumbs:** keyboard navigation enhancement (#DS-3334) ([#1146](https://github.com/koobiq/angular-components/issues/1146)) ([7d5fe73](https://github.com/koobiq/angular-components/commit/7d5fe730ee40a0b9ff96f84febbcda20dfbd3ce4))
 * feature  **docs:** migrated to SSR (#DS-3683) ([#1121](https://github.com/koobiq/angular-components/issues/1121)) ([4d18a40](https://github.com/koobiq/angular-components/commit/4d18a40bd36b14d6312a4a423581bb4915ce0599))
 * feature  **filter-bar:** added onClearPipe (#DS-4458) ([#1156](https://github.com/koobiq/angular-components/issues/1156)) ([ee1ab46](https://github.com/koobiq/angular-components/commit/ee1ab4693cbefe259fa6d751024f15627448dda7))
 * feature  **list:** changed behavior on list option removal (#DS-4272) ([#1139](https://github.com/koobiq/angular-components/issues/1139)) ([5f9a637](https://github.com/koobiq/angular-components/commit/5f9a6378ebc476b8fb5641ff86f4e90aab39044d))
 * feature  **navbar:** change top elements (#DS-4298) ([#1132](https://github.com/koobiq/angular-components/issues/1132)) ([e688b63](https://github.com/koobiq/angular-components/commit/e688b638b6c09cb34f56b900850eaf688f389d9c))
 * feature  **popover:** added [kbqPopoverContext] (#DS-2586) ([#1078](https://github.com/koobiq/angular-components/issues/1078)) ([dd452b7](https://github.com/koobiq/angular-components/commit/dd452b733151451cc5958f23b1dbd3b195e96f1e))
 * feature  **schematics:** init icon-replacement schematic (#DS-4363) ([#1133](https://github.com/koobiq/angular-components/issues/1133)) ([ab45c96](https://github.com/koobiq/angular-components/commit/ab45c96bfbd0d1486e7971f21acf722a4bfdd4d6))
 * feature  **tags:** apply KbqFieldSizingContent directive to KbqTagInput (#DS-4204) ([#1066](https://github.com/koobiq/angular-components/issues/1066)) ([a0412f8](https://github.com/koobiq/angular-components/commit/a0412f8691e92b01b286ebdc2e9ee52a1df97e3f))
 * feature  **tags:** enhance keyboard navigation and update tabIndex handling (#DS-4367) ([#1142](https://github.com/koobiq/angular-components/issues/1142)) ([a68f0f1](https://github.com/koobiq/angular-components/commit/a68f0f16ea5151d500be2fd1ada639e88c1ddb13))
 * feature  **time-range:** added user-defined presets (#DS-4226) ([#1062](https://github.com/koobiq/angular-components/issues/1062)) ([5ead761](https://github.com/koobiq/angular-components/commit/5ead761f1acaedf0240cb358500121d0a8c15273))
 * feature  **top-bar:** lower the height (#DS-4297) ([#1123](https://github.com/koobiq/angular-components/issues/1123)) ([054d85a](https://github.com/koobiq/angular-components/commit/054d85a5de68eb5e8e410300314265f9a7721f14))

# 18.36.0 (2025-10-23)

### Koobiq

 * bug fix  added types for elementRef (#DS-4221) ([#1028](https://github.com/koobiq/angular-components/issues/1028)) ([0d9e11e](https://github.com/koobiq/angular-components/commit/0d9e11eb1947ed8430ae731c70de55515cbd1f65))
 * bug fix  **docs:** destroy examples before fetching new document (#DS-4159) ([#1020](https://github.com/koobiq/angular-components/issues/1020)) ([75385d4](https://github.com/koobiq/angular-components/commit/75385d4e8787b2e40c9ee40609ccae7011bb26ff))
 * bug fix  **docs:** trim ms-word code on copy (#DS-4182) ([#1037](https://github.com/koobiq/angular-components/issues/1037)) ([351aabd](https://github.com/koobiq/angular-components/commit/351aabdb94dd8b56eb6cce665d49cf0279612ff7))
 * bug fix  e2e workflow checkout ref (#DS-4070) ([#1045](https://github.com/koobiq/angular-components/issues/1045)) ([e2db96b](https://github.com/koobiq/angular-components/commit/e2db96be86ed2a49909ce4e8fdbdd11c21660b02))
 * bug fix  **file-upload:** set focus after delete properly (#DS-4090) ([#1058](https://github.com/koobiq/angular-components/issues/1058)) ([84212d6](https://github.com/koobiq/angular-components/commit/84212d62afe285e152085c666e79acdf6309585b))
 * bug fix  **filter-bar:** horizontal scroll in datetime pipe (#DS-4267) ([#1069](https://github.com/koobiq/angular-components/issues/1069)) ([2a84349](https://github.com/koobiq/angular-components/commit/2a84349f9bd5a22cfa12fff843a0c561636c32e6))
 * bug fix  **filter-bar:** pipe value changes without an event (#DS-4218) ([#1059](https://github.com/koobiq/angular-components/issues/1059)) ([a8f1733](https://github.com/koobiq/angular-components/commit/a8f1733fef6e95d94fbca30d488c11a43f5dc834))
 * bug fix  **form-field:** hints gap (#DS-4249) ([#1061](https://github.com/koobiq/angular-components/issues/1061)) ([5d99fd9](https://github.com/koobiq/angular-components/commit/5d99fd9f090324a299efe3d05831ce387828a690))
 * bug fix  **markdown:** сhanged default bg to transparent (#DS-3909) ([#1050](https://github.com/koobiq/angular-components/issues/1050)) ([ed6753a](https://github.com/koobiq/angular-components/commit/ed6753a5c72e293c5800f5514c45de1843e46012))
 * bug fix  **markdown:** auto set vertical margins (#DS-3912) ([#1051](https://github.com/koobiq/angular-components/issues/1051)) ([24f569b](https://github.com/koobiq/angular-components/commit/24f569b44ef43f1e7e5e8fe8b1ade8a58d9e4b2f))
 * bug fix  **navbar:** unstable state of collapsed after init (#DS-3997) ([#1044](https://github.com/koobiq/angular-components/issues/1044)) ([3c1f25d](https://github.com/koobiq/angular-components/commit/3c1f25d9e1ae91f5b0157ad50ecd0abb8a39a390))
 * bug fix  **overflow-items:** overflow detection when container has justify-content property (#DS-4013) ([#968](https://github.com/koobiq/angular-components/issues/968)) ([c74b968](https://github.com/koobiq/angular-components/commit/c74b96843405a26cab89684ad04cf3ca04573d84))
 * bug fix  **pop-up:** added Program in PopUpTriggers (#DS-4151) ([#1024](https://github.com/koobiq/angular-components/issues/1024)) ([bd7ede4](https://github.com/koobiq/angular-components/commit/bd7ede49398f293bee03d866bc9270a23ed3cd48))
 * bug fix  **select, tree-select:** no space between the custom trigger and icons (#DS-4201) ([#1060](https://github.com/koobiq/angular-components/issues/1060)) ([9024a3b](https://github.com/koobiq/angular-components/commit/9024a3bb1d127d15f71cabca9c073c0e46f51866))
 * bug fix  **select:** prevent hidden calc on multiline (#DS-4242) ([#1049](https://github.com/koobiq/angular-components/issues/1049)) ([eaf0367](https://github.com/koobiq/angular-components/commit/eaf03676d7e0dce6be89912df9007be4b9229a05))
 * bug fix  **tags:** incorrect tag splitting when pasting (#DS-4152) ([#1023](https://github.com/koobiq/angular-components/issues/1023)) ([e742428](https://github.com/koobiq/angular-components/commit/e742428abe7fb1de740e7beade44a54c4eda5a95))
 * bug fix  **tags:** selection state (#DS-4161, #DS-4200) ([#1036](https://github.com/koobiq/angular-components/issues/1036)) ([1008bd8](https://github.com/koobiq/angular-components/commit/1008bd8cb5472cb07229767ac186763cb95af5a0))
 * bug fix  **toast:** multiline for title and caption (#DS-3916) ([#1055](https://github.com/koobiq/angular-components/issues/1055)) ([8a6334c](https://github.com/koobiq/angular-components/commit/8a6334c5bc61ed3294e09ff639558beda1f49e52))
 * bug fix  **tree-select:** default panelWidth (#DS-4202) ([#1056](https://github.com/koobiq/angular-components/issues/1056)) ([3812337](https://github.com/koobiq/angular-components/commit/381233773c95de5219cc38d7fea49d4489d0c869))
 * bug fix  **tree-select:** duplicated focus frame with lazy loading (#DS-4193) ([#1067](https://github.com/koobiq/angular-components/issues/1067)) ([cc3505e](https://github.com/koobiq/angular-components/commit/cc3505e070c0822250b2637597672ee2528f5ab8))
 * bug fix  **tree-select:** expand on closed panel (#DS-4207) ([#1053](https://github.com/koobiq/angular-components/issues/1053)) ([24a163a](https://github.com/koobiq/angular-components/commit/24a163a9a35c07584f050ffd8824571465d7752d))
 * feature  **app-switcher:** added new component (#DS-4040) ([#1012](https://github.com/koobiq/angular-components/issues/1012)) ([68c529f](https://github.com/koobiq/angular-components/commit/68c529fa2d3953a245d0a4b764f3b368d9429630))
 * feature  **inline-edit:** aligned focus order (#DS-4210) ([#1052](https://github.com/koobiq/angular-components/issues/1052)) ([f8af5f3](https://github.com/koobiq/angular-components/commit/f8af5f32dacf3fd4ac2b96e9db7730a89425c9ff))
 * feature  **inline-edit:** handle tab navigation (#DS-4160) ([#1048](https://github.com/koobiq/angular-components/issues/1048)) ([2892067](https://github.com/koobiq/angular-components/commit/289206708564d39d792574e547fe2eba3db1d595))
 * feature  **inline-edit:** init component (#DS-3929) ([#978](https://github.com/koobiq/angular-components/issues/978)) ([f8888a7](https://github.com/koobiq/angular-components/commit/f8888a7636a028be30bc217960525c2f3cd662bf))
 * feature  **navbar, navbar-ic:** new icon for toggle (#DS-4154) ([#1068](https://github.com/koobiq/angular-components/issues/1068)) ([3090687](https://github.com/koobiq/angular-components/commit/3090687927d1197a07bb3570465b0ccb742927f0))
 * feature  **notification-center:** added new component  (#DS-4039) ([#1043](https://github.com/koobiq/angular-components/issues/1043)) ([6db8715](https://github.com/koobiq/angular-components/commit/6db8715488398d8acc217eeddf01fe94832422ac))
 * feature  **overflow-items:** added orientation support (#DS-4158) ([#1032](https://github.com/koobiq/angular-components/issues/1032)) ([5489135](https://github.com/koobiq/angular-components/commit/548913540cb72de20ccb18bedad090239ada221b))
 * feature  **popover:** paddings for small size (#DS-2611) ([#1054](https://github.com/koobiq/angular-components/issues/1054)) ([53d955b](https://github.com/koobiq/angular-components/commit/53d955b36aeaaf0f163b64757934702a546e116e))
 * feature  **search-expandable:** added new component (#DS-3950) ([#1027](https://github.com/koobiq/angular-components/issues/1027)) ([3f52a26](https://github.com/koobiq/angular-components/commit/3f52a26f6ef4a2d163c16ba6e11e06390d3775ae))
 * feature  **select:** disable search below option threshold (#DS-3921) ([#1019](https://github.com/koobiq/angular-components/issues/1019)) ([2ba066c](https://github.com/koobiq/angular-components/commit/2ba066cc55abff0bef38bd6a90c79b7a70950de4))
 * feature  **split-button:** added new component (#DS-4174) ([#1030](https://github.com/koobiq/angular-components/issues/1030)) ([898cdfe](https://github.com/koobiq/angular-components/commit/898cdfe0a2f927665402e609b7dae825d82b399d))
 * feature  **tags:** added drag-and-drop functionality for tag-list (#DS-4093) ([#1025](https://github.com/koobiq/angular-components/issues/1025)) ([a422338](https://github.com/koobiq/angular-components/commit/a4223382f313d054112c59fc184c7e3c28cadcb7))
 * feature  **tags:** added SPACE key support for selection (#DS-4265) ([#1065](https://github.com/koobiq/angular-components/issues/1065)) ([b19df88](https://github.com/koobiq/angular-components/commit/b19df8881791788e1a07edab41c43e310014f55b))
 * feature  **tags:** added tag selection on focus for non multiple tag-list (#DS-4212) ([#1029](https://github.com/koobiq/angular-components/issues/1029)) ([3873e72](https://github.com/koobiq/angular-components/commit/3873e72f284abb2ceaaa229d24e2b092bd7dc145))
 * feature  **tags:** implemented removable/selectable logic (#DS-4092) ([#1010](https://github.com/koobiq/angular-components/issues/1010)) ([2191861](https://github.com/koobiq/angular-components/commit/2191861fd5b66cc95c9f6b6c756ab5efa57f8a0c))
 * feature  **tags:** remove SPACE selection behavior (#DS-4195) ([#1033](https://github.com/koobiq/angular-components/issues/1033)) ([ae7a734](https://github.com/koobiq/angular-components/commit/ae7a73437ece6c75b838fc2ef45dfcd37b15d619))
 * feature  **tags:** unselect tags on blur (#DS-4199) ([#1063](https://github.com/koobiq/angular-components/issues/1063)) ([a6882dd](https://github.com/koobiq/angular-components/commit/a6882dd7e47e31d9b5b6dc5fce6922eece0b7f2c))
 * feature  **time-range:** init component (#DS-3951) ([#1031](https://github.com/koobiq/angular-components/issues/1031)) ([e8b175f](https://github.com/koobiq/angular-components/commit/e8b175fc5debc588f3f600da1da959a7eea371a7))
 * revert  e2e auto trigger (#DS-4070) ([#1047](https://github.com/koobiq/angular-components/issues/1047)) ([73703ca](https://github.com/koobiq/angular-components/commit/73703cabfcc2cf5b17062b18513dffe1e9ddc184))

# 18.35.0 (2025-09-12)

### Koobiq

 * bug fix  **button:** add border-color for disabled state (#DS-4144) ([#1011](https://github.com/koobiq/angular-components/issues/1011)) ([3279d77](https://github.com/koobiq/angular-components/commit/3279d7732a6d7d7b8914248ba5cfd85d55722d1a))
 * bug fix  **datepicker:** console error when using DatePicker (#DS-4100) ([#994](https://github.com/koobiq/angular-components/issues/994)) ([34db865](https://github.com/koobiq/angular-components/commit/34db865718616515e6917eb58538587c89327ef8))
 * bug fix  **filter-bar:** update pipe templates (#DS-4157) ([#1017](https://github.com/koobiq/angular-components/issues/1017)) ([d1a42ab](https://github.com/koobiq/angular-components/commit/d1a42ab11b31b254bb0092b1c70e2a8c849f4866))
 * bug fix  **popover:** removed arrow overlap on trigger (#DS-4125) ([#1016](https://github.com/koobiq/angular-components/issues/1016)) ([12f8b5a](https://github.com/koobiq/angular-components/commit/12f8b5ad48932dbccebd33f63ab1b72bd448bf13))
 * bug fix  **textarea:** aligned paddings with design (#DS-4054) ([#1014](https://github.com/koobiq/angular-components/issues/1014)) ([0963570](https://github.com/koobiq/angular-components/commit/09635709237f2ee5040c3cab751e83b18df91a88))
 * feature  **file-upload:** provide locale info via input prop (#DS-4135) ([#995](https://github.com/koobiq/angular-components/issues/995)) ([1e73302](https://github.com/koobiq/angular-components/commit/1e7330255f259dc216b70247ca706525e2400ad0))
 * feature  **filter-bar:** added progress state for saving filter (#DS-4075) ([#1009](https://github.com/koobiq/angular-components/issues/1009)) ([c54729a](https://github.com/koobiq/angular-components/commit/c54729ae36d91577877f488b64b416f1455396be))
 * feature  **navbar-ic:** added navbar-ic (#DS-4038) ([#964](https://github.com/koobiq/angular-components/issues/964)) ([fe49fb4](https://github.com/koobiq/angular-components/commit/fe49fb426700947d2b0a1eedb1377b0a85728670))
 * feature  **select:** added [viewValue] for option (#DS-4116) ([#996](https://github.com/koobiq/angular-components/issues/996)) ([cd7b9f3](https://github.com/koobiq/angular-components/commit/cd7b9f34074a6bd86b5babc8b2054d383c0682e7))
 * feature  **tag:** implemented editable tags (#DS-4091) ([#987](https://github.com/koobiq/angular-components/issues/987)) ([7caac5b](https://github.com/koobiq/angular-components/commit/7caac5bc9a016519c86a0e06c8377aaf2909ae8e))
 * feature  **tags,core:** added KbqFieldSizingContent directive (#DS-4146) ([#999](https://github.com/koobiq/angular-components/issues/999)) ([d6d45cb](https://github.com/koobiq/angular-components/commit/d6d45cb989a1fc6bfc0579487c1f5db42f7393b5))

# 18.34.0 (2025-08-26)

### Koobiq

 * bug fix  **actions-panel:** overlay container position (#DS-4037) ([#942](https://github.com/koobiq/angular-components/issues/942)) ([042ec41](https://github.com/koobiq/angular-components/commit/042ec41d7d76c2598d800c397bc05b0b2e629016))
 * bug fix  **actions-panel:** position and size on scrolling and resizing (#DS-4062) ([#962](https://github.com/koobiq/angular-components/issues/962)) ([1da69da](https://github.com/koobiq/angular-components/commit/1da69daa9743958567e5ff7ec1b7327df6615c41))
 * bug fix  **datepicker:** disable months for min and max (#DS-4136) ([#991](https://github.com/koobiq/angular-components/issues/991)) ([4c5ce29](https://github.com/koobiq/angular-components/commit/4c5ce2926d05a731a8742e55a5900e167abc9b72))
 * bug fix  **examples:** actions-panel runtime error (#DS-4037) ([#943](https://github.com/koobiq/angular-components/issues/943)) ([de709f0](https://github.com/koobiq/angular-components/commit/de709f0ae9abf1333a85ec0c866680dce0617f89))
 * bug fix  **experimental:** form-field control paddings (#DS-4068) ([#973](https://github.com/koobiq/angular-components/issues/973)) ([776fb83](https://github.com/koobiq/angular-components/commit/776fb83db6f49f2454ada2e9a541c11266f6e904))
 * bug fix  **file-upload:** lowered hint color specificity order (#DS-4114) ([#992](https://github.com/koobiq/angular-components/issues/992)) ([01a4f0e](https://github.com/koobiq/angular-components/commit/01a4f0ef2cecb754b86689ea971bb7514aed657e))
 * bug fix  **filter-bar:** console.error in [KbqPipeMinWidth] (#DS-4099) ([#993](https://github.com/koobiq/angular-components/issues/993)) ([c4c3508](https://github.com/koobiq/angular-components/commit/c4c3508a5dbcb74bc873f6990d5858de1602de75))
 * bug fix  **filter-bar:** emit onClosePipe event (#DS-4097) ([#985](https://github.com/koobiq/angular-components/issues/985)) ([ab3b598](https://github.com/koobiq/angular-components/commit/ab3b598f99bff250efdfbd04b82f5cf8799fe3ff))
 * bug fix  **filter-bar:** pipe closes after all options are selected (#DS-4132) ([#990](https://github.com/koobiq/angular-components/issues/990)) ([d362dc7](https://github.com/koobiq/angular-components/commit/d362dc7f27cb8ea437d1bb7e7e3f80949f66aeed))
 * bug fix  **form-field:** autofill (#DS-4060) ([#977](https://github.com/koobiq/angular-components/issues/977)) ([0e1cb6d](https://github.com/koobiq/angular-components/commit/0e1cb6d5ec615614a32d6ab551efe2cf2c6c3e60))
 * bug fix  **input:** invalid state for kbqInputPassword (#DS-4050) ([#981](https://github.com/koobiq/angular-components/issues/981)) ([5c421c6](https://github.com/koobiq/angular-components/commit/5c421c6e02a7edecac419176c1cbfb0836dd2534))
 * bug fix  **input:** properly set cursor position on number removal (#DS-3237) ([#941](https://github.com/koobiq/angular-components/issues/941)) ([41fa906](https://github.com/koobiq/angular-components/commit/41fa90617a385bad49295ca1e6057a422085a971))
 * bug fix  **modal:** removed form submission on "X" button (#DS-3792) ([#940](https://github.com/koobiq/angular-components/issues/940)) ([79edad9](https://github.com/koobiq/angular-components/commit/79edad9f70488b2dc8233f3299f0345b69fd3f93))
 * bug fix  **select,tree-select:** set disabled state at proper step (#DS-4071) ([#965](https://github.com/koobiq/angular-components/issues/965)) ([dd7bd96](https://github.com/koobiq/angular-components/commit/dd7bd965a0be1f89f304809d7d238ce844ddace7))
 * bug fix  **sidebar:** keybindings (#DS-4003) ([#946](https://github.com/koobiq/angular-components/issues/946)) ([93b2a2a](https://github.com/koobiq/angular-components/commit/93b2a2a1a14dfd32b26670b75485973801ac309b))
 * bug fix  **sidepanel:** close panel on indent click (#DS-4053) ([#983](https://github.com/koobiq/angular-components/issues/983)) ([30db66d](https://github.com/koobiq/angular-components/commit/30db66dfa77d4b17d939029f705ea7f87c90c9c0))
 * bug fix  **tags:** double focus frame (#DS-4064) ([#982](https://github.com/koobiq/angular-components/issues/982)) ([21949ed](https://github.com/koobiq/angular-components/commit/21949ed0897ca592116b63347acbf17bba8cebf0))
 * bug fix  **textarea:** incorrect height after growth (#DS-3297) ([#961](https://github.com/koobiq/angular-components/issues/961)) ([5fbeeb3](https://github.com/koobiq/angular-components/commit/5fbeeb305a9698093a197fc137308ff43d97645d))
 * feature  **clamped-text:** init component (#DS-4051) ([#967](https://github.com/koobiq/angular-components/issues/967)) ([9ad2b6a](https://github.com/koobiq/angular-components/commit/9ad2b6af067e66abd8d58e3d9197b4c2ad185a24))
 * feature  **content-panel:** added KbqContentPanelModule (#DS-3891) ([#922](https://github.com/koobiq/angular-components/issues/922)) ([00dada5](https://github.com/koobiq/angular-components/commit/00dada5e92a3bef2b4f14ca11cd0c7f0ef8ab0d5))
 * feature  **docs:** validation guide (#DS-3038) ([#929](https://github.com/koobiq/angular-components/issues/929)) ([728a766](https://github.com/koobiq/angular-components/commit/728a76647d1cf7f7a9aec8ba512663d4a07e6b48))
 * feature  **dynamic-translation:** added KbqDynamicTranslationModule (#DS-3949) ([#976](https://github.com/koobiq/angular-components/issues/976)) ([69e75fd](https://github.com/koobiq/angular-components/commit/69e75fd2f897d540eded9d9a456e2b814998a525))
 * feature  **form-field:** focus and targeting area (#DS-3983) ([#945](https://github.com/koobiq/angular-components/issues/945)) ([dd69d4f](https://github.com/koobiq/angular-components/commit/dd69d4fda65b303b1516a1a266b085cb7c954a84))
 * feature  **select:** default panelMinWidth set to 200px (#DS-4066) ([#960](https://github.com/koobiq/angular-components/issues/960)) ([9a04616](https://github.com/koobiq/angular-components/commit/9a04616018bc188e306064ce0a3bf3ba16c5d9d5))
 * feature  **sidepanel:** allow dynamic config update (#DS-4053) ([#984](https://github.com/koobiq/angular-components/issues/984)) ([3d3dcab](https://github.com/koobiq/angular-components/commit/3d3dcab55c99bd6f8949babd2e225f96978877ad))
 * feature  **username:** init component (#DS-3296) ([#944](https://github.com/koobiq/angular-components/issues/944)) ([6fae4d7](https://github.com/koobiq/angular-components/commit/6fae4d71fa646fb09b5b0b8c8abd88512480321a))

# 18.33.0 (2025-07-29)

### Koobiq

 * bug fix  **breadcrumbs:** resolve hydration duplication (#DS-3679) ([#930](https://github.com/koobiq/angular-components/issues/930)) ([1b1cc59](https://github.com/koobiq/angular-components/commit/1b1cc599d540850369d4d3ffd87c22b2720859cd))
 * bug fix  **button:** set default color on init (#DS-3991) ([#925](https://github.com/koobiq/angular-components/issues/925)) ([fc39df5](https://github.com/koobiq/angular-components/commit/fc39df5020c33a02db5829debd06f12853a34615))
 * bug fix  **datepicker:** don' t set error on blur for required (#DS-3520) ([#937](https://github.com/koobiq/angular-components/issues/937)) ([733a9f7](https://github.com/koobiq/angular-components/commit/733a9f7041c2a7fdadb25866385e2c742e508146))
 * bug fix  **docs:** added form-field for sitemap (#DS-3995) ([#921](https://github.com/koobiq/angular-components/issues/921)) ([1f7cb3c](https://github.com/koobiq/angular-components/commit/1f7cb3c7f4123f604734d6c5f82c7aedb180ebcb))
 * bug fix  **docs:** resolved missing preview & examples (#DS-3960) ([#932](https://github.com/koobiq/angular-components/issues/932)) ([e83b1c4](https://github.com/koobiq/angular-components/commit/e83b1c41cabbe86bd3696b155ed8376da9ad701a))
 * bug fix  **file-upload:** added default font (#DS-4032) ([#934](https://github.com/koobiq/angular-components/issues/934)) ([2b1223d](https://github.com/koobiq/angular-components/commit/2b1223de18923c85cda866bfd88bd6a14843b204))
 * bug fix  **filter-bar:** filter list is not displayed (#DS-4035) ([#936](https://github.com/koobiq/angular-components/issues/936)) ([676a059](https://github.com/koobiq/angular-components/commit/676a05904d9c3b672c5054d6b533680b8943895c))
 * bug fix  **filter-bar:** open filter after reset (#DS-4000) ([#933](https://github.com/koobiq/angular-components/issues/933)) ([b3131c0](https://github.com/koobiq/angular-components/commit/b3131c07694808765925287460b6d86e66496a93))
 * bug fix  **input:** adjust password focus for validation (#DS-3965) ([#926](https://github.com/koobiq/angular-components/issues/926)) ([fe46a31](https://github.com/koobiq/angular-components/commit/fe46a319d83b9f80f6edd2602a66e6722e70d2a1))
 * bug fix  **styles:** font-style (#DS-3989) ([#938](https://github.com/koobiq/angular-components/issues/938)) ([29e1fd6](https://github.com/koobiq/angular-components/commit/29e1fd6599fe9c5de691ec2d3145777fa95653e1))
 * bug fix  **tree-select:** positioning when space is limited (#DS-3966) ([#919](https://github.com/koobiq/angular-components/issues/919)) ([80b2137](https://github.com/koobiq/angular-components/commit/80b21374f9c0e4244fb8d1b96941b1a9a4c3ebf3))
 * feature  **option:** new action button (#DS-3648) ([#923](https://github.com/koobiq/angular-components/issues/923)) ([c56dd73](https://github.com/koobiq/angular-components/commit/c56dd73c8177001f9f66e95fa2e9abbe484a8f58))
 * feature  **select, tree-select:** added multiline (#DS-3120) ([#927](https://github.com/koobiq/angular-components/issues/927)) ([c85119f](https://github.com/koobiq/angular-components/commit/c85119f9e7890127c3964b028bf0e9911b611477))

# 18.32.0 (2025-07-15)

### Koobiq

 * bug fix  **actions-panel:** setup OverlayContainer from providers (#DS-3930) ([#901](https://github.com/koobiq/angular-components/issues/901)) ([f57912c](https://github.com/koobiq/angular-components/commit/f57912cfa3698fd662df7ae185a2bb7beaebb077))
 * bug fix  **chore:** jest-preset-angular warning (#DS-3896) ([#904](https://github.com/koobiq/angular-components/issues/904)) ([8de7816](https://github.com/koobiq/angular-components/commit/8de781606bff66e2ea93b327bb8ce8d726613f11))
 * bug fix  **code-block:** viewLess button event handling on enter keydown (#DS-3860) ([#907](https://github.com/koobiq/angular-components/issues/907)) ([cc34c3e](https://github.com/koobiq/angular-components/commit/cc34c3e224967e7c30bb87f6abd824a74c63dbfa))
 * bug fix  **common:** check theme warning (#DS-3182) ([#878](https://github.com/koobiq/angular-components/issues/878)) ([e3cb6cc](https://github.com/koobiq/angular-components/commit/e3cb6cc969b87721101161c871f1409fdd08d6d3))
 * bug fix  **datepicker:** incorrect operation of navigation via tab for date selection (#DS-3928) ([#897](https://github.com/koobiq/angular-components/issues/897)) ([e8f197f](https://github.com/koobiq/angular-components/commit/e8f197f04990e24ac730190dd750011e796b0ed3))
 * bug fix  **ellipsis-center,file-upload:** name column width recalculation (#DS-3936) ([#895](https://github.com/koobiq/angular-components/issues/895)) ([ba3f316](https://github.com/koobiq/angular-components/commit/ba3f316e7cf13166fad6a91e020517659c0633c5))
 * bug fix  **examples:** progress-bar runtime error (#DS-3961) ([#910](https://github.com/koobiq/angular-components/issues/910)) ([36f9979](https://github.com/koobiq/angular-components/commit/36f9979cfd76fb289e86e3b9aaadc32085c331c7))
 * bug fix  **file-upload:** error on last file deleted (#DS-3935) ([#896](https://github.com/koobiq/angular-components/issues/896)) ([99d8989](https://github.com/koobiq/angular-components/commit/99d8989c850960467bcd2f29fb46111e080f291a))
 * bug fix  **filter-bar:** onFilterChange and onChangePipe are out of sync (#DS-3927) ([#894](https://github.com/koobiq/angular-components/issues/894)) ([bd145d5](https://github.com/koobiq/angular-components/commit/bd145d597271cbfbe9fcfe62128ebdcadc4570f8))
 * bug fix  **input:** cannot enter minus in NumberInput (#DS-3952) ([#903](https://github.com/koobiq/angular-components/issues/903)) ([cfa382c](https://github.com/koobiq/angular-components/commit/cfa382cf49f66b774c2cf248e234a639072c612e))
 * bug fix  **input:** different font size in hints (#DS-3984) ([#917](https://github.com/koobiq/angular-components/issues/917)) ([8edc60d](https://github.com/koobiq/angular-components/commit/8edc60df83f908daa000de356587d150eb23c8ce))
 * bug fix  local launch karma error (#DS-3878) ([#881](https://github.com/koobiq/angular-components/issues/881)) ([fbdfcef](https://github.com/koobiq/angular-components/commit/fbdfcef1d379488fdfb4d2ecc2a2b10c27747a3a))
 * bug fix  **overflow-items,actions-panel:** additional resize observer target (#DS-3885) ([#877](https://github.com/koobiq/angular-components/issues/877)) ([d399574](https://github.com/koobiq/angular-components/commit/d399574b1fb31b120dc1f3e89d68ac369517d041))
 * bug fix  **scrollbar:** ssr compatability error (#DS-3854) ([#913](https://github.com/koobiq/angular-components/issues/913)) ([0820fe9](https://github.com/koobiq/angular-components/commit/0820fe991e9e81b93504bc40ed3dd48c4905871e))
 * bug fix  **timezone:** runtime error (#DS-3963) ([#911](https://github.com/koobiq/angular-components/issues/911)) ([d1fad8e](https://github.com/koobiq/angular-components/commit/d1fad8e460040e1bd3cf5e0f7743dcb9094f8c9f))
 * bug fix  **toast:** fixed animation (#DS-2507) ([#902](https://github.com/koobiq/angular-components/issues/902)) ([09f2282](https://github.com/koobiq/angular-components/commit/09f2282c328d840898f35937a04d9716a6987db6))
 * bug fix  **toast:** multiline for content (#DS-3916) ([#900](https://github.com/koobiq/angular-components/issues/900)) ([70383f1](https://github.com/koobiq/angular-components/commit/70383f1051fa17b11caaf9f00e24a82a95b4efd9))
 * bug fix  **top-bar:** properly align end container (#DS-3886) ([#879](https://github.com/koobiq/angular-components/issues/879)) ([9b06f38](https://github.com/koobiq/angular-components/commit/9b06f38399ab8a493050995f522d230c71fda324))
 * bug fix  **tree-select:** "Nothing found" is not displayed (#DS-3837) ([#875](https://github.com/koobiq/angular-components/issues/875)) ([74fd977](https://github.com/koobiq/angular-components/commit/74fd97779b8cc7b515fc822ed49d8541f11ad0b5))
 * bug fix  **tree-select:** positioning when space is limited (#DS-3966) ([a01fbf6](https://github.com/koobiq/angular-components/commit/a01fbf67bb5474e4a17e3c34e1dad6c0185a54c2))
 * feature  added KBQ_WINDOW injetion token for SSR compatibility (#DS-3684) ([#905](https://github.com/koobiq/angular-components/issues/905)) ([2c1ff9c](https://github.com/koobiq/angular-components/commit/2c1ff9ca53b8f2ed7e734e0dd75208c421711df1))
 * feature  **autocomplete:** added cleaner (#DS-2736) ([#892](https://github.com/koobiq/angular-components/issues/892)) ([717de27](https://github.com/koobiq/angular-components/commit/717de27bf695f782733f2b719482e8880dc43a48))
 * feature  **docs,empty-state:** upd example image (#DS-2879) ([#882](https://github.com/koobiq/angular-components/issues/882)) ([3e82b9b](https://github.com/koobiq/angular-components/commit/3e82b9bb23046124cbc9b8ac9f47b247ecac92f7))
 * feature  **docs:** added title (#DS-3904) ([#883](https://github.com/koobiq/angular-components/issues/883)) ([66da8ad](https://github.com/koobiq/angular-components/commit/66da8ad4ab8d2b1347b7a1ef4620fe56d6d6dee4))
 * feature  **docs:** upd migration section text (#DS-3934) ([#893](https://github.com/koobiq/angular-components/issues/893)) ([894ee5c](https://github.com/koobiq/angular-components/commit/894ee5c0775e503846e2f586edc48887a735ded2))
 * feature  **form-field:** added fieldset (#DS-3807) ([#890](https://github.com/koobiq/angular-components/issues/890)) ([0a540c8](https://github.com/koobiq/angular-components/commit/0a540c82c70fe2ce0bc2ad90ed7c98b7709403b7))
 * feature  **form-field:** merge original and experimental modules (#DS-3463) ([#869](https://github.com/koobiq/angular-components/issues/869)) ([a83e35c](https://github.com/koobiq/angular-components/commit/a83e35c79a08092645e6f33e962ff0d437f7fe24))
 * feature  **form-field:** new paddings (#DS-3804) ([#909](https://github.com/koobiq/angular-components/issues/909)) ([2b46c34](https://github.com/koobiq/angular-components/commit/2b46c347c5c74f9e1c0aa074d6853c64ae748fbc))
 * feature  **form-field:** position of icons in inputs (#DS-3817) ([#906](https://github.com/koobiq/angular-components/issues/906)) ([1d1231e](https://github.com/koobiq/angular-components/commit/1d1231e683b57131ac5d433bdf0e028869eeef02))
 * feature  **input:** stepper redesign (#DS-3678) ([#876](https://github.com/koobiq/angular-components/issues/876)) ([d9aa00a](https://github.com/koobiq/angular-components/commit/d9aa00aa6751e71bd395e5ed8d1aadd26d7d0ad0))
 * feature  **toggle:** upd checked/indeterminate disabled colors (#DS-3861) ([#884](https://github.com/koobiq/angular-components/issues/884)) ([f51f55f](https://github.com/koobiq/angular-components/commit/f51f55fa7e890afa559e32d76c4498a073253cc0))
 * feature  **tree:** change indent for node (#DS-3223) ([#891](https://github.com/koobiq/angular-components/issues/891)) ([a6d9bd0](https://github.com/koobiq/angular-components/commit/a6d9bd0561bc0c85bdf0d9c5780a3f3e5219df5d))

# 18.31.0 (2025-06-27)

### Koobiq

 * bug fix  **docs:** actions-panel overview example (#DS-3518) ([#860](https://github.com/koobiq/angular-components/issues/860)) ([bd35fd8](https://github.com/koobiq/angular-components/commit/bd35fd8f657e5e7fb964a3d2508f09e49a7b963b))
 * bug fix  **docs:** build warning (#DS-3823) ([#857](https://github.com/koobiq/angular-components/issues/857)) ([f338cb0](https://github.com/koobiq/angular-components/commit/f338cb0c375043bf686362aa4487e1c542a3e491))
 * bug fix  **filter-bar:** after selection all values ​​are not reset (#DS-3863) ([#863](https://github.com/koobiq/angular-components/issues/863)) ([aff9a48](https://github.com/koobiq/angular-components/commit/aff9a48db47ea4b24ffbe8cd876a4b315ba01b4b))
 * bug fix  **filter-bar:** event is emitted 2 times when selecting and closing a filter (#DS-3862) ([#867](https://github.com/koobiq/angular-components/issues/867)) ([bc258a6](https://github.com/koobiq/angular-components/commit/bc258a6879dd7f371dab3f576ab9df3a783477ab))
 * bug fix  **filter-bar:** incorrect operation of ctrl+a (#DS-3884) ([#873](https://github.com/koobiq/angular-components/issues/873)) ([f9216c5](https://github.com/koobiq/angular-components/commit/f9216c5922bfb190de3104bf6e4821f71e35d8c1))
 * feature  **datepicker:** added calendar button states (#DS-2870) ([#859](https://github.com/koobiq/angular-components/issues/859)) ([92c0701](https://github.com/koobiq/angular-components/commit/92c07013c0cd60338eb9e861f2a356f8f59dfb0d))
 * feature  **docs:** schematics welcome images (#DS-3831) ([#865](https://github.com/koobiq/angular-components/issues/865)) ([d31872d](https://github.com/koobiq/angular-components/commit/d31872d22c1e3c1b05774f6996c47b6e4219824d))
 * feature  **docs:** v17 -> v18 migration guide (#DS-3848) ([#871](https://github.com/koobiq/angular-components/issues/871)) ([5aed576](https://github.com/koobiq/angular-components/commit/5aed5767cbf76e4f14d8e63d1f64edf689da8ad0))
 * feature  **filter-bar:** added option for "all selected = nothing selected" behavior (#DS-3881) ([#872](https://github.com/koobiq/angular-components/issues/872)) ([e9f3ee0](https://github.com/koobiq/angular-components/commit/e9f3ee00c14eb763a69435136badb5290438dcc1))
 * feature  **option:** gray highlighting of selected options (#DS-3587) ([#868](https://github.com/koobiq/angular-components/issues/868)) ([546fddc](https://github.com/koobiq/angular-components/commit/546fddc58352bafab2e066be89e0de272f307479))
 * feature  **tree:** added checked state + examples (#DS-3580) ([#870](https://github.com/koobiq/angular-components/issues/870)) ([6c3e94c](https://github.com/koobiq/angular-components/commit/6c3e94c508c3f473fc69419eb82670d35b0990ca))

# 18.30.0 (2025-06-19)

### Koobiq

 * bug fix  **core:** provide rounding options in filesize formatter (#DS-3806) ([#830](https://github.com/koobiq/angular-components/issues/830)) ([5e58197](https://github.com/koobiq/angular-components/commit/5e58197fb032b5e814064aaf3f43462da91261ec))
 * bug fix  **docs:** changed table cell vertical align (#DS-3349) ([#849](https://github.com/koobiq/angular-components/issues/849)) ([a47040c](https://github.com/koobiq/angular-components/commit/a47040caec2804d0b4727129318fc58c2bd68357))
 * bug fix  **file-upload:** layout improvements (#DS-3714) ([#825](https://github.com/koobiq/angular-components/issues/825)) ([848ebfc](https://github.com/koobiq/angular-components/commit/848ebfc66ca1a1c40bc386647835d5888a0e9da7))
 * bug fix  **file-upload:** synced file type validation (#DS-3331) ([#848](https://github.com/koobiq/angular-components/issues/848)) ([7fa8ab6](https://github.com/koobiq/angular-components/commit/7fa8ab6e0524f8b98f3bd7ef1f21828003a9c67f))
 * bug fix  **overflow-items:** does not stretch to maximum width (#DS-3809) ([#827](https://github.com/koobiq/angular-components/issues/827)) ([da410ef](https://github.com/koobiq/angular-components/commit/da410ef11e0217b98f170ea6145b093cdafbef80))
 * bug fix  **select:** two elements with focus frame (#DS-3407) ([#826](https://github.com/koobiq/angular-components/issues/826)) ([4c486b0](https://github.com/koobiq/angular-components/commit/4c486b08606b324e3145651d18a864dfae97197b))
 * bug fix  **tooltip:** restore previous logic by default and add option for new (#DS-3677) ([#851](https://github.com/koobiq/angular-components/issues/851)) ([7b9f753](https://github.com/koobiq/angular-components/commit/7b9f7535e897d3ce4a61308176da0b644455183e))
 * feature  **code-block:** updated keyboard focus state according to design (#DS-3247) ([#850](https://github.com/koobiq/angular-components/issues/850)) ([38fef80](https://github.com/koobiq/angular-components/commit/38fef80d384880871b668a8387f56991bdf33b24))
 * feature  **file-upload:** added file size info in single (#DS-2362) ([#838](https://github.com/koobiq/angular-components/issues/838)) ([ae56dee](https://github.com/koobiq/angular-components/commit/ae56dee88f8bc0089726ae82b1fba74bfdf9834a))
 * feature  **file-upload:** split css vars by component type (#DS-3784) ([#836](https://github.com/koobiq/angular-components/issues/836)) ([56bc769](https://github.com/koobiq/angular-components/commit/56bc769eba7315550d55d0dc15f7856c33528154))
 * feature  **input:** make stepper always visible (#DS-3794) ([#837](https://github.com/koobiq/angular-components/issues/837)) ([86b46b3](https://github.com/koobiq/angular-components/commit/86b46b3aa532f2d76e3864ca37ed40199bdde92f))

# 18.29.0 (2025-06-04)

### Koobiq

 * bug fix  **actions-panel:** overlay margin (#DS-3802) ([#814](https://github.com/koobiq/angular-components/issues/814)) ([2cd4f60](https://github.com/koobiq/angular-components/commit/2cd4f602ed13c1796d5f461df88a1b5539cf32af))
 * bug fix  **breadcrumbs:** resolve duplication on hydration (#DS-3679) ([#798](https://github.com/koobiq/angular-components/issues/798)) ([3ebdbda](https://github.com/koobiq/angular-components/commit/3ebdbda9c43c6f74d98c639b00f94e4cde851b18))
 * bug fix  **datepicker:** text color for selected date (#DS-3803) ([#817](https://github.com/koobiq/angular-components/issues/817)) ([c53908d](https://github.com/koobiq/angular-components/commit/c53908da27a849332e87c2edf4a2e39962fe3fcb))
 * bug fix  **docs:** applied fix for examples section (#DS-3706) ([#783](https://github.com/koobiq/angular-components/issues/783)) ([38c64ab](https://github.com/koobiq/angular-components/commit/38c64abfab70d845581cbcdd80da85bf88524638))
 * bug fix  **docs:** set default filter after deletion (#DS-3685) ([#768](https://github.com/koobiq/angular-components/issues/768)) ([a61e075](https://github.com/koobiq/angular-components/commit/a61e075699d99006ef27d615df5f190e1e7f943c))
 * bug fix  **dropdown:** nested item trigger icon color (#DS-3715) ([#779](https://github.com/koobiq/angular-components/issues/779)) ([0c7c74c](https://github.com/koobiq/angular-components/commit/0c7c74c4e69d158e9e93396d03769373871c339e))
 * bug fix  **file-upload:** added single-file-upload min-height (#DS-3775) ([#767](https://github.com/koobiq/angular-components/issues/767)) ([5cbb713](https://github.com/koobiq/angular-components/commit/5cbb713d48b7c81a2cac1d724970accd4e10541e))
 * bug fix  **file-upload:** disabled state colors (#DS-3824) ([#806](https://github.com/koobiq/angular-components/issues/806)) ([ba43fdc](https://github.com/koobiq/angular-components/commit/ba43fdc7e4dfb86624accb1ba855e13adffe8b1a))
 * bug fix  **filter-bar:** align icon in filters (#DS-3561) ([#782](https://github.com/koobiq/angular-components/issues/782)) ([3d46f9b](https://github.com/koobiq/angular-components/commit/3d46f9b02d35a2ebe9f642e42990e7d1ae79693a))
 * bug fix  **filter-bar:** emit one event when all options are selected (#DS-3771) ([#781](https://github.com/koobiq/angular-components/issues/781)) ([23496a0](https://github.com/koobiq/angular-components/commit/23496a0a1dafb3cda85e0fe863157bac4aa04178))
 * bug fix  **filter-bar:** initial invalid state on empty filter name (#DS-3526) ([#764](https://github.com/koobiq/angular-components/issues/764)) ([0dc048e](https://github.com/koobiq/angular-components/commit/0dc048ee0ce523e9965fe8b92d10d4d1854ab8fa))
 * bug fix  **filter-bar:** save filter and changes + examples (#DS-3687) ([#762](https://github.com/koobiq/angular-components/issues/762)) ([3452692](https://github.com/koobiq/angular-components/commit/3452692af7dadbb635f02b052efc877c13d54068))
 * bug fix  **form-field,experimental:** selectors nesting  (#DS-3787) ([#802](https://github.com/koobiq/angular-components/issues/802)) ([68fc744](https://github.com/koobiq/angular-components/commit/68fc7447933c72864d67d52c013a669f168c9cbe))
 * bug fix  **form-field:** password-hint colors (#DS-3796) ([#793](https://github.com/koobiq/angular-components/issues/793)) ([b36f349](https://github.com/koobiq/angular-components/commit/b36f349594a863dab7b36d8441a235ea21f38996))
 * bug fix  **input:** clipboard modification on macos (#DS-3087) ([#797](https://github.com/koobiq/angular-components/issues/797)) ([01bb9b6](https://github.com/koobiq/angular-components/commit/01bb9b66f262824a9a169b1b51ad977a0acdec0e))
 * bug fix  **input:** disable font ligatures in password input (#DS-3779) ([#816](https://github.com/koobiq/angular-components/issues/816)) ([41db2ae](https://github.com/koobiq/angular-components/commit/41db2ae45bc79f2e6009d5ab910a155e57c563a1))
 * bug fix  **overflow-items:** debounceTime attribute default value (#DS-3788) ([#801](https://github.com/koobiq/angular-components/issues/801)) ([c684019](https://github.com/koobiq/angular-components/commit/c684019b297edc8261bca8bf7143931a302b73b2))
 * bug fix  **select:** text color for error state (#DS-3156) ([#761](https://github.com/koobiq/angular-components/issues/761)) ([467ae1b](https://github.com/koobiq/angular-components/commit/467ae1b7008011bad2dda1db3e6517add7acd75d))
 * bug fix  **styles:** set box-sizing: initial (#DS-3786) ([#819](https://github.com/koobiq/angular-components/issues/819)) ([dce78cc](https://github.com/koobiq/angular-components/commit/dce78ccc5e0a227459201d917bc0e10ef3ef30d2))
 * feature  **core:** update filesize formatter & docs (#DS-3357) ([#766](https://github.com/koobiq/angular-components/issues/766)) ([a7c54b2](https://github.com/koobiq/angular-components/commit/a7c54b273020319e76f42d4691d499724887cba3))
 * feature  **docs,popover:** added example for arrow adjustments (#DS-3260) ([#784](https://github.com/koobiq/angular-components/issues/784)) ([961c403](https://github.com/koobiq/angular-components/commit/961c403aace25199833a2e9d31155accd67afb67))
 * feature  **docs,toggle:** added & updated examples (#DS-1487) ([#785](https://github.com/koobiq/angular-components/issues/785)) ([ca73e13](https://github.com/koobiq/angular-components/commit/ca73e1301d3d0c92d27fc55e77fe17dfd593375d))
 * feature  **filter-bar:** tree-select pipe (#DS-3529) ([#794](https://github.com/koobiq/angular-components/issues/794)) ([cc9936d](https://github.com/koobiq/angular-components/commit/cc9936d5a6f2a9d9b5662e4025ecc072bb5fb7d2))
 * feature  **formatter:** use thin-space for groups (#DS-3087) ([#796](https://github.com/koobiq/angular-components/issues/796)) ([ddd15c8](https://github.com/koobiq/angular-components/commit/ddd15c89b17a78406db29ce7f678a1d9b6e10564))
 * feature  **tags:** added warning color (#DS-2472) ([#759](https://github.com/koobiq/angular-components/issues/759)) ([75fdae5](https://github.com/koobiq/angular-components/commit/75fdae56d9f496cb9f34c342c5eac561434e9dd8))

# 18.28.0 (2025-05-20)

### Koobiq

 * bug fix  **docs:** upd article layout (#DS-3706) ([#735](https://github.com/koobiq/angular-components/issues/735)) ([77d0133](https://github.com/koobiq/angular-components/commit/77d0133846c09ebed32a33afc0f18303a9efd013))
 * bug fix  **file-upload:** show icon when file is selected (#DS-3183) ([#737](https://github.com/koobiq/angular-components/issues/737)) ([d4dda20](https://github.com/koobiq/angular-components/commit/d4dda205ac6ed1d7e7bb19b3221592fd94947df2))
 * bug fix  **filter-bar:** added onClosePipe output (#DS-3769) ([#755](https://github.com/koobiq/angular-components/issues/755)) ([af6346e](https://github.com/koobiq/angular-components/commit/af6346e061213877360ab5c3f5fa20e78b8a3abc))
 * bug fix  **markdown:** white-space and paddings for code block (#DS-3777) ([#754](https://github.com/koobiq/angular-components/issues/754)) ([59f798d](https://github.com/koobiq/angular-components/commit/59f798d0e19948e22bf101d2d42199c1f9812c9d))
 * bug fix  **select, tree-select:** added handler (keydown.space) for cleaner (#DS-3143) ([#747](https://github.com/koobiq/angular-components/issues/747)) ([cfc7bb0](https://github.com/koobiq/angular-components/commit/cfc7bb075e47471dacaddfb974f9da5349fc66a4))
 * feature  **filter-bar:** examples with search (#DS-3750) ([#733](https://github.com/koobiq/angular-components/issues/733)) ([883ee4b](https://github.com/koobiq/angular-components/commit/883ee4b2a5af72e7be2ef17a2a132dba57046839))

# 18.27.0 (2025-05-15)

### Koobiq

 * bug fix  **breadcrumbs:** remove wrap-mode from default (#DS-3760) ([#726](https://github.com/koobiq/angular-components/issues/726)) ([08cced7](https://github.com/koobiq/angular-components/commit/08cced765b2d3926190c99967fbd1bfe67a27655))
 * bug fix  **icon:** `[color]` is overridden by other states (#DS-3476) ([#716](https://github.com/koobiq/angular-components/issues/716)) ([02e487f](https://github.com/koobiq/angular-components/commit/02e487f4cb2499537b37f6d813e757086fd74a2c))
 * bug fix  **input:** do nothing if insertion results is NaN (#DS-3697) ([#722](https://github.com/koobiq/angular-components/issues/722)) ([c9b7997](https://github.com/koobiq/angular-components/commit/c9b79979460008598d660b4300289208c8379b72))
 * bug fix  **pop-up:** unstable hiding interval (#DS-3766) ([#727](https://github.com/koobiq/angular-components/issues/727)) ([019451a](https://github.com/koobiq/angular-components/commit/019451ace50029a46b1537f06fad964bd0b98f2d))
 * bug fix  **select, tree-select:** state color (#DS-3751) ([#718](https://github.com/koobiq/angular-components/issues/718)) ([6eb31ef](https://github.com/koobiq/angular-components/commit/6eb31ef5cd12afce3a082881249570df53dbc9e1))
 * bug fix  **toast:** adjust margin when used custom position (#DS-3370) ([#714](https://github.com/koobiq/angular-components/issues/714)) ([9d4a870](https://github.com/koobiq/angular-components/commit/9d4a870013932f4429e20bb837acc6a466c2868c))
 * feature  **docs:** default icon color in modal (#DS-3747) ([#720](https://github.com/koobiq/angular-components/issues/720)) ([4a16621](https://github.com/koobiq/angular-components/commit/4a166212267dc4db7ef064d5deff5b90a260637d))
 * feature  **docs:** schematics section (#DS-3646) ([#728](https://github.com/koobiq/angular-components/issues/728)) ([ebc60a4](https://github.com/koobiq/angular-components/commit/ebc60a45cbaa12f86d344ebe8c226b77d8b0c49e))
 * feature  **filter-bar:** added master checkbox (#DS-3731) ([#730](https://github.com/koobiq/angular-components/issues/730)) ([00ecf64](https://github.com/koobiq/angular-components/commit/00ecf644c345aa6aae509e307c73a89edd1794c9))
 * feature  **filter-bar:** added readonly pipe (#DS-3690) ([#723](https://github.com/koobiq/angular-components/issues/723)) ([0a09f03](https://github.com/koobiq/angular-components/commit/0a09f032b020d0dfbe3293264cb69d0408105313))
 * feature  **toggle:** progress state (#DS-3462) ([#724](https://github.com/koobiq/angular-components/issues/724)) ([b752b40](https://github.com/koobiq/angular-components/commit/b752b4004d2e756eaadea1bf636774080e4725d5))

# 18.26.0 (2025-04-29)

### Koobiq

 * bug fix  **checkbox:** max-width overflow (#DS-3644) ([#713](https://github.com/koobiq/angular-components/issues/713)) ([00201f2](https://github.com/koobiq/angular-components/commit/00201f28d0660d190283ac3065a8244a025dfef2))
 * bug fix  **checkbox:** removed bottom margin (#DS-3723) ([#707](https://github.com/koobiq/angular-components/issues/707)) ([7350541](https://github.com/koobiq/angular-components/commit/7350541e318728134b3b14b51a0598d13fc4ccb4))
 * bug fix  **core:** select optgroup label font-size (#DS-3670) ([#700](https://github.com/koobiq/angular-components/issues/700)) ([3fb548e](https://github.com/koobiq/angular-components/commit/3fb548e2d30afa5b7c57c000a75b8d85b071b5b2))
 * bug fix  **file-upload:** corrected file add emit on click (#DS-3451) ([#706](https://github.com/koobiq/angular-components/issues/706)) ([1658514](https://github.com/koobiq/angular-components/commit/1658514336b206a1cb51f5a2f8226a87dc40b0f2))
 * bug fix  **list:** focused option border radius (#DS-3707) ([#703](https://github.com/koobiq/angular-components/issues/703)) ([04b11c6](https://github.com/koobiq/angular-components/commit/04b11c61e654cf7039ac581f8acf43e061d9d7fd))
 * bug fix  **modal, sidepanel:** header paddings (#DS-3385) ([#712](https://github.com/koobiq/angular-components/issues/712)) ([2b94e4d](https://github.com/koobiq/angular-components/commit/2b94e4dd85dabfbe44972ccd7b073c65197e8b7b))
 * bug fix  **popover:** closing popover in tab (#DS-3525) ([#708](https://github.com/koobiq/angular-components/issues/708)) ([acd4c60](https://github.com/koobiq/angular-components/commit/acd4c60e6e56952437e605d383672c48fa1be84a))
 * bug fix  **tags:** mark tag-list pristine on init (#DS-3669) ([#710](https://github.com/koobiq/angular-components/issues/710)) ([be19c50](https://github.com/koobiq/angular-components/commit/be19c50174dd1632f4b2ebed74015c1d5f1eaa40))
 * bug fix  **textarea:** aligned paddings with design (#DS-3720) ([#702](https://github.com/koobiq/angular-components/issues/702)) ([5fa40df](https://github.com/koobiq/angular-components/commit/5fa40df87961566a94c4184d2b4356c91487e089))
 * feature  **top-bar:** updated docs examples (#DS-3487) ([#600](https://github.com/koobiq/angular-components/issues/600)) ([835c70c](https://github.com/koobiq/angular-components/commit/835c70cff51d4fbc729556e6d8a99a8ab4495cc0))

# 18.25.0 (2025-04-24)

### Koobiq

 * bug fix  **docs,toast:** close button alignment (#DS-3693) ([#698](https://github.com/koobiq/angular-components/issues/698)) ([8be71aa](https://github.com/koobiq/angular-components/commit/8be71aa1cc9a03638c35d69a50adc26adb940462))
 * bug fix  **dropdown:** nested item icon position (#DS-3642) ([#696](https://github.com/koobiq/angular-components/issues/696)) ([dbb2702](https://github.com/koobiq/angular-components/commit/dbb2702157066d142af4362c1c5a97abbd8ed440))
 * bug fix  **file-upload:** removed infinite change detection (#DS-3493) ([#682](https://github.com/koobiq/angular-components/issues/682)) ([b4bfa7a](https://github.com/koobiq/angular-components/commit/b4bfa7a7b22309b79309a8d803163b7b022ec29b))
 * bug fix  **file-upload:** resolved types ([#692](https://github.com/koobiq/angular-components/issues/692)) ([21ea414](https://github.com/koobiq/angular-components/commit/21ea414fe841f9e420b55643485cf55b88b0523e))
 * bug fix  **file-upload:** sync events order on files changes (#DS-3451) ([#687](https://github.com/koobiq/angular-components/issues/687)) ([d841a57](https://github.com/koobiq/angular-components/commit/d841a5725f05aef8a54898711125dc4421926e8c))
 * bug fix  **icon:** prevent events in disabled state for icon-button (#DS-3639) ([#695](https://github.com/koobiq/angular-components/issues/695)) ([7afc7ae](https://github.com/koobiq/angular-components/commit/7afc7ae6a974efbcdcef510a87244d3bb7388f89))
 * bug fix  **modal:** default function for close (#DS-3589) ([#688](https://github.com/koobiq/angular-components/issues/688)) ([c6ead9f](https://github.com/koobiq/angular-components/commit/c6ead9f1f42e3a91aaa2f201b4a384fe5710e16a))
 * bug fix  **scrollbar:** firefox scrollbar width (#DS-3582) ([#685](https://github.com/koobiq/angular-components/issues/685)) ([b01ba88](https://github.com/koobiq/angular-components/commit/b01ba886e8bd4fba63bb1801b39b81c4a8519442))
 * bug fix  **tags:** default color (#DS-3705) ([#690](https://github.com/koobiq/angular-components/issues/690)) ([45d08a1](https://github.com/koobiq/angular-components/commit/45d08a1deb3877a8cabeb244b36cd6be207ef203))
 * bug fix  **tags:** sync placeholder padding with design (#DS-3484) ([#691](https://github.com/koobiq/angular-components/issues/691)) ([44b2b9b](https://github.com/koobiq/angular-components/commit/44b2b9bc07a11d2692d0ba018ec5fadd0ce33fd0))
 * bug fix  **toggle:** hint color, typography and spacing (#DS-3666) ([#689](https://github.com/koobiq/angular-components/issues/689)) ([f24205c](https://github.com/koobiq/angular-components/commit/f24205c12bf5235ad7183b4dd242785c4cf4fb38))
 * feature  **badge:** added disabled color (#DS-3571) ([#694](https://github.com/koobiq/angular-components/issues/694)) ([19e2056](https://github.com/koobiq/angular-components/commit/19e2056bcce3e52822940a4613976554944cd190))

# 18.24.0 (2025-04-22)

### Koobiq

 * bug fix  **badge:** icon color with contrast-fade (#DS-3632) ([#678](https://github.com/koobiq/angular-components/issues/678)) ([f4ee53a](https://github.com/koobiq/angular-components/commit/f4ee53ad77b8435d8d9be0e5c3c3cdc4adb562a9))
 * bug fix  **button:** default color (#DS-3686) ([#670](https://github.com/koobiq/angular-components/issues/670)) ([709a7e4](https://github.com/koobiq/angular-components/commit/709a7e4d509e68605275252822ae3b1a9b7158d8))
 * bug fix  **docs:** code block language (#DS-3174) ([#677](https://github.com/koobiq/angular-components/issues/677)) ([2784479](https://github.com/koobiq/angular-components/commit/27844792fd673ef3a83e7c861524f551e0a9dcfd))
 * bug fix  **docs:** docsearch button keyboard focus (#DS-3010) ([#674](https://github.com/koobiq/angular-components/issues/674)) ([4d4945c](https://github.com/koobiq/angular-components/commit/4d4945ce2ca54331f3ec643718a70d21a15ddf1a))
 * bug fix  **filter-bar:** clear pipe with button (#DS-3682) ([#671](https://github.com/koobiq/angular-components/issues/671)) ([bf96188](https://github.com/koobiq/angular-components/commit/bf961881dccf69377654f5fca2d1801836c89275))
 * bug fix  **filter-bar:** different pipes with the same type (#DS-3692) ([#680](https://github.com/koobiq/angular-components/issues/680)) ([6eb0b60](https://github.com/koobiq/angular-components/commit/6eb0b60840311a9e6df1887ee956b3b2cc487a9c))
 * bug fix  **filter-bar:** formatting date ranges (#DS-3689) ([#676](https://github.com/koobiq/angular-components/issues/676)) ([a865252](https://github.com/koobiq/angular-components/commit/a865252affee0d1953063b0272f7e86d38232bf5))
 * bug fix  **filter-bar:** placeholder without localization (#DS-3698) ([#681](https://github.com/koobiq/angular-components/issues/681)) ([2295fa5](https://github.com/koobiq/angular-components/commit/2295fa5bd37a3914eb922eb7a264584a196a3646))
 * bug fix  **markdown:** multiline border in link (#DS-3598) ([#672](https://github.com/koobiq/angular-components/issues/672)) ([dd1e3e3](https://github.com/koobiq/angular-components/commit/dd1e3e359ab902e58b2bf9372da4b61bd7106caf))
 * feature  **toggle:** added click on enter (#DS-3656) ([#675](https://github.com/koobiq/angular-components/issues/675)) ([02c7c19](https://github.com/koobiq/angular-components/commit/02c7c19f5dba1521e0303cb820570b710e9c83fb))

# 18.23.0 (2025-04-18)

### Koobiq

 * bug fix  **ag-grid:** koobiq CSS component design tokens (#DS-3662) ([#660](https://github.com/koobiq/angular-components/issues/660)) ([1743478](https://github.com/koobiq/angular-components/commit/17434782cf453733d806eee89be22cc6378c989f))
 * bug fix  **breadcrumbs:** fixed error on component import (#DS-3523) ([#658](https://github.com/koobiq/angular-components/issues/658)) ([7949cd4](https://github.com/koobiq/angular-components/commit/7949cd471a0802d18eb533427f45f2d504fece2f))
 * bug fix  **docs:** removed [@docs-private](https://github.com/docs-private) from public API (#DS-3424) ([#665](https://github.com/koobiq/angular-components/issues/665)) ([ea8576c](https://github.com/koobiq/angular-components/commit/ea8576ca360c8b2c7993dc284c425e01292b25bf))
 * bug fix  **filter-bar:** platform detection (#DS-3511) ([#653](https://github.com/koobiq/angular-components/issues/653)) ([c1dba41](https://github.com/koobiq/angular-components/commit/c1dba41f2809409e038e6dd160e027c27d438ead))
 * bug fix  **filter-bar:** size of label in date pipe (#DS-3643) ([#655](https://github.com/koobiq/angular-components/issues/655)) ([c1c58da](https://github.com/koobiq/angular-components/commit/c1c58da317c6a6ac29feed0b287afea07c771c91))
 * bug fix  **link:** underline in pseudo link (#DS-3671) ([#664](https://github.com/koobiq/angular-components/issues/664)) ([1c170cd](https://github.com/koobiq/angular-components/commit/1c170cd2f4ada81ad10b7d6470424fe873302439))
 * bug fix  **radio, toggle:** multiline support (#DS-3538) ([#657](https://github.com/koobiq/angular-components/issues/657)) ([227083a](https://github.com/koobiq/angular-components/commit/227083a76e1cd9bef1cf94dba53e4a16bd9ad97c))
 * bug fix  **tooltip:** tooltip is not hidden (#DS-3673) ([#667](https://github.com/koobiq/angular-components/issues/667)) ([c2af83b](https://github.com/koobiq/angular-components/commit/c2af83bdc28e2e7293b87c5f5f93cc443f86ad04))
 * feature  **docs:** added "new" section badge in sidenav (#DS-3386) ([#662](https://github.com/koobiq/angular-components/issues/662)) ([4fa9063](https://github.com/koobiq/angular-components/commit/4fa9063e158f65eeb3644f76fe43b97326f913cf))
 * feature  **docs:** added сore section (#DS-3340) ([#654](https://github.com/koobiq/angular-components/issues/654)) ([199fefb](https://github.com/koobiq/angular-components/commit/199fefb3b788a042d767c9cec4c4e48a694e7b9b))
 * feature  **docs:** removed components health page (#DS-3566) ([#651](https://github.com/koobiq/angular-components/issues/651)) ([603f48e](https://github.com/koobiq/angular-components/commit/603f48e6cfcc1a81d8ad4383fb570047bbaa777b))
 * feature  **filter-bar:** custom pipe (#DS-3530) ([#659](https://github.com/koobiq/angular-components/issues/659)) ([cba129c](https://github.com/koobiq/angular-components/commit/cba129c56e4fd6d41ddd217839ff925d4e7bb9c3))
 * feature  **toggle:** indeterminate state (#DS-3483) ([#650](https://github.com/koobiq/angular-components/issues/650)) ([72ec2eb](https://github.com/koobiq/angular-components/commit/72ec2eb0c28303e37a5d28eb032cb46cd39aa2df))

# 18.22.0 (2025-04-11)

### Koobiq

* bug fix  **alert:** align info variant with design (#DS-3602) ([#648](https://github.com/koobiq/angular-components/issues/648)) ([e47a699](https://github.com/koobiq/angular-components/commit/e47a6996df229e988c24225dbe9a0ea7a4db645f))
* bug fix  **link:** multiline link with icon (#DS-3616) ([#644](https://github.com/koobiq/angular-components/issues/644)) ([0b8804d](https://github.com/koobiq/angular-components/commit/0b8804d7f2e5fa84e052109526819d395c0f8e01))
* bug fix  **navbar:** async item alignment in vertical navbar for second navbar-container with OnPush (#DS-3645) ([#646](https://github.com/koobiq/angular-components/issues/646)) ([b8eab20](https://github.com/koobiq/angular-components/commit/b8eab20f13fd82fd12b53915693b9e7d8fd6abf3))
* bug fix  **select, tree-select:** icon color in invalid state (#DS-3192) ([#642](https://github.com/koobiq/angular-components/issues/642)) ([1fba38c](https://github.com/koobiq/angular-components/commit/1fba38c41e348a34dce335676f2332ba201c07ab))
* bug fix  **select, tree-select:** return focus after clearing (#DS-3144) ([#641](https://github.com/koobiq/angular-components/issues/641)) ([7e9839a](https://github.com/koobiq/angular-components/commit/7e9839a8737d9ab8d8c9b621671bdf14ce85b485))
* feature  **empty-state:** update empty-state sizes (#DS-3507) (#623) ([4f6c86a](https://github.com/koobiq/angular-components/commit/4f6c86ae0b0de86e90e549e1d17ed4782def0e6d))
* feature  **loader-overlay:** update loader-overlay sizes (#DS-3507) (#624) ([9078268](https://github.com/koobiq/angular-components/commit/9078268278bc93d128213cc8466f43232efe77bc))
* feature  **breadcrumbs:** support wrap mode (#DS-3352) ([#566](https://github.com/koobiq/angular-components/issues/566)) ([60486ce](https://github.com/koobiq/angular-components/commit/60486ce4f56afa5b1b09f64fcba15574e57e13ac))
* feature  **popover:** trigger popover on hover (#DS-3531) ([#647](https://github.com/koobiq/angular-components/issues/647)) ([7fb6dbc](https://github.com/koobiq/angular-components/commit/7fb6dbc5f1eaae514ae2f59fcf0e39ed82f3af69))
* feature  **schematics:** added base schematic script for parsing template (#DS-3594) ([#645](https://github.com/koobiq/angular-components/issues/645)) ([96713b7](https://github.com/koobiq/angular-components/commit/96713b7d0fa36f1c2c84681e633a0e0306fd247a))

#### BREAKING CHANGES
*   The `big` input property has been replaced by `size`. Use the `empty-state-size-attr` schematic to migrate your code automatically.
*   The `compact` input property has been replaced by `size`. Use the `loader-overlay-size-attr` schematic to migrate your code automatically.

# 18.21.0 (2025-04-03)

### Koobiq

 * bug fix  **button:** animation in progress state (#DS-3563) ([#614](https://github.com/koobiq/angular-components/issues/614)) ([909d99e](https://github.com/koobiq/angular-components/commit/909d99e3c0df68159a707681c688fc73e953c43f))
 * bug fix  **docs:** api tab in tag component (#DS-3524) ([#631](https://github.com/koobiq/angular-components/issues/631)) ([c558955](https://github.com/koobiq/angular-components/commit/c55895512d35bdf87ae6466a227bdfdfceebf85b))
 * bug fix  **docs:** incorrect action when opening an icon via a link (#DS-3295) ([#626](https://github.com/koobiq/angular-components/issues/626)) ([9d695a8](https://github.com/koobiq/angular-components/commit/9d695a812b27d9f46c03dc0dad489f06ab0820c4))
 * bug fix  **docs:** reset button in filter-bar (#DS-3535) ([#607](https://github.com/koobiq/angular-components/issues/607)) ([8e40733](https://github.com/koobiq/angular-components/commit/8e4073356c1018ab339fda119b75cc9d623bcd5a))
 * bug fix  **filter-bar:** default values for date pipe (#DS-3533) ([#609](https://github.com/koobiq/angular-components/issues/609)) ([5386b30](https://github.com/koobiq/angular-components/commit/5386b30e49a02b592c30a05f3da7085011f5b4d0))
 * bug fix  **filter-bar:** disabling apply button in text-pipe (#DS-3534) ([#602](https://github.com/koobiq/angular-components/issues/602)) ([ae7bcc2](https://github.com/koobiq/angular-components/commit/ae7bcc27bec22df981a37ac78dbc7ae52f07b5f6))
 * bug fix  **filter-bar:** paddings in date pipe (#DS-3528) ([#606](https://github.com/koobiq/angular-components/issues/606)) ([863d2a0](https://github.com/koobiq/angular-components/commit/863d2a0fb86e7491189398e570a9f7780e8ce659))
 * bug fix  **filter-bar:** use rangeShortDateTime in datetime pipe (#DS-3532) ([#603](https://github.com/koobiq/angular-components/issues/603)) ([2b3a222](https://github.com/koobiq/angular-components/commit/2b3a22201eba30aa343efff97019b5c09431877b))
 * bug fix  **form-field, select, tree-select:** legacy validate directive selector (#DS-3515) ([#608](https://github.com/koobiq/angular-components/issues/608)) ([470fc85](https://github.com/koobiq/angular-components/commit/470fc85d974410082a7917735c621d05ab7cd63a))
 * bug fix  **form-field:** shadow focus in error state (#DS-3527) ([#605](https://github.com/koobiq/angular-components/issues/605)) ([0437c25](https://github.com/koobiq/angular-components/commit/0437c254a23b067636e24d3d09771b82862b1ec1))
 * bug fix  **formatter:** added locale service and docs (#DS-3383) ([#601](https://github.com/koobiq/angular-components/issues/601)) ([a989570](https://github.com/koobiq/angular-components/commit/a98957064667f8f811ff4b3583c55cdf663278b7))
 * bug fix  **input:** pasting numbers from clipboard (#DS-3021) ([#635](https://github.com/koobiq/angular-components/issues/635)) ([1232882](https://github.com/koobiq/angular-components/commit/12328828be13c40eb2886fb159dce35f15294449))
 * bug fix  **link:** noUnderline attribute (#DS-3464) ([#596](https://github.com/koobiq/angular-components/issues/596)) ([dc3ec88](https://github.com/koobiq/angular-components/commit/dc3ec888e5eb18453f1edee6aabc062c90b25561))
 * bug fix  **navbar:** collapseText does not work if there is no kbq-navbar-title (#DS-3570) ([#633](https://github.com/koobiq/angular-components/issues/633)) ([c8f1579](https://github.com/koobiq/angular-components/commit/c8f1579a552a701b1e81ae1ff455dc1aad9fff85))
 * bug fix  **navbar:** tooltips not showing after initialization (#DS-3569) ([#632](https://github.com/koobiq/angular-components/issues/632)) ([852f1ec](https://github.com/koobiq/angular-components/commit/852f1ec43cefe360d3682a9e8431a35e7002e48b))
 * bug fix  **popover:** show on ENTER keydown (#DS-3303) ([#604](https://github.com/koobiq/angular-components/issues/604)) ([e79cbe2](https://github.com/koobiq/angular-components/commit/e79cbe2248334dc9ebbf4c8ddd7d34bda7f5f04c))
 * bug fix  **progress-spinner:** remove gap if ng-content is not provided (#DS-3568) ([#615](https://github.com/koobiq/angular-components/issues/615)) ([c1bad66](https://github.com/koobiq/angular-components/commit/c1bad662db47efca43dc4fce0b89b72801089559))
 * bug fix  relative-imports ([#637](https://github.com/koobiq/angular-components/issues/637)) ([a802f6a](https://github.com/koobiq/angular-components/commit/a802f6aac5c9d30877f7c18d35a2427d6c180392))
 * feature  **breadcrumbs:** negative margin (#DS-3457) ([#611](https://github.com/koobiq/angular-components/issues/611)) ([9ae3311](https://github.com/koobiq/angular-components/commit/9ae331157d2933fcc5b290286a687ea0f72aca91))
 * feature  **button:** reduce side padding in buttons (#DS-3072) ([#613](https://github.com/koobiq/angular-components/issues/613)) ([a71e645](https://github.com/koobiq/angular-components/commit/a71e645765f120f2ff4dab333f55ce75ec478508))
 * feature  **docs:** note required @radix-ng/primitives package (#DS-3494) ([#616](https://github.com/koobiq/angular-components/issues/616)) ([a6b8456](https://github.com/koobiq/angular-components/commit/a6b845619356f8ee4039dfebbf7ae8ca88010f1d))
 * feature  **filter-bar:** localization for en-US, es-LA, fa-IR, pt-BR, tk-TM and zh-CN (#DS-3512) ([#634](https://github.com/koobiq/angular-components/issues/634)) ([561b39f](https://github.com/koobiq/angular-components/commit/561b39ff6c5cf5f5dfdd16cd23ad999ba5fcab6b))
 * feature  **filter-bar:** textarea in filter-bar (#DS-3434) ([#630](https://github.com/koobiq/angular-components/issues/630)) ([a6ac1ec](https://github.com/koobiq/angular-components/commit/a6ac1ec416ff7144076db846265188a0f3137355))
 * feature  **overflow-items:** added property to prevents item hide ([#627](https://github.com/koobiq/angular-components/issues/627)) ([4f25913](https://github.com/koobiq/angular-components/commit/4f25913d3f3e3219ae3b30d49dfd00c4f0bd1139))
 * feature  **overflow-items:** hide items in the middle ([#621](https://github.com/koobiq/angular-components/issues/621)) ([92cc90b](https://github.com/koobiq/angular-components/commit/92cc90b81e9fed653e2d6b870f7ce1f503d51c4e))
 * feature  **scrollbar:** updated thumb color states (#DS-2866) ([#622](https://github.com/koobiq/angular-components/issues/622)) ([5186c0b](https://github.com/koobiq/angular-components/commit/5186c0b31b26bd862773cf5514e7ff0f305c8bc1))
 * feature  **sidepanel:** added input truncateText in kbq-sidepanel-header (#DS-3605) ([#636](https://github.com/koobiq/angular-components/issues/636)) ([f6840f2](https://github.com/koobiq/angular-components/commit/f6840f2e2de1e68fe08e0f50bf03f7ffa026d3cd))

# 18.20.0 (2025-03-21)

### Koobiq

 * bug fix  **dl:** does not switch to vertical on initial render (#DS-3542) ([#598](https://github.com/koobiq/angular-components/issues/598)) ([dd8ebb4](https://github.com/koobiq/angular-components/commit/dd8ebb4b1df359c27cabd28e5c51d434907e4883))
 * bug fix  **docs:** search for icon (#DS-3481) ([#597](https://github.com/koobiq/angular-components/issues/597)) ([851ebd6](https://github.com/koobiq/angular-components/commit/851ebd60329b6f169c3dffac8fe68209e381d6fa))
 * bug fix  **filter-bar:** cancelButton name ([f0ad786](https://github.com/koobiq/angular-components/commit/f0ad78686e6ef09e336facea273ea817c3aacace))
 * bug fix  **list, tree:** set focus to selected option (#DS-3422) ([#588](https://github.com/koobiq/angular-components/issues/588)) ([3badce3](https://github.com/koobiq/angular-components/commit/3badce3470800ce0bc21a4d066961d2e90c1c316))
 * bug fix  **navbar:** async item alignment in vertical navbar (#DS-3519) ([#589](https://github.com/koobiq/angular-components/issues/589)) ([dcdff7a](https://github.com/koobiq/angular-components/commit/dcdff7a276ff29f7e1ca86a3ebbc4f6ef9b66076))
 * bug fix  **radio:** removed duplicated input styles ([#595](https://github.com/koobiq/angular-components/issues/595)) ([502f971](https://github.com/koobiq/angular-components/commit/502f9716df85448bb82b41eb5f5d6b7fd732dbfd))
 * bug fix  **radio:** vertical gap and size (#DS-3490) ([#585](https://github.com/koobiq/angular-components/issues/585)) ([8d3954b](https://github.com/koobiq/angular-components/commit/8d3954bb9ede3e24aaf1df780a36527f4ff00b9a))
 * bug fix  **timezone:** rounded timezone options (#DS-3429) ([#584](https://github.com/koobiq/angular-components/issues/584)) ([320c53a](https://github.com/koobiq/angular-components/commit/320c53a9302844f54d4d3a2e68997ed29e0b084a))
 * feature  **styles:** removed duplicated mixin ([#592](https://github.com/koobiq/angular-components/issues/592)) ([7fc8403](https://github.com/koobiq/angular-components/commit/7fc840315939afe55af2782015ea4339971f156f))
 * feature  **tags, option, select:** disabled user-select (#DS-3141) ([#590](https://github.com/koobiq/angular-components/issues/590)) ([abde492](https://github.com/koobiq/angular-components/commit/abde492923b60a87a45b6ad3ef44e71f9b03c36a))

# 18.19.0 (2025-03-17)

### Koobiq

 * bug fix  **dl:** resize error when element is hidden (#DS-3475) ([#578](https://github.com/koobiq/angular-components/issues/578)) ([12ef89f](https://github.com/koobiq/angular-components/commit/12ef89f13b957159029d1c627f48b660d86c6d3b))
 * bug fix  **docs:** links after adding localization (#DS-3437) ([#577](https://github.com/koobiq/angular-components/issues/577)) ([1e2873b](https://github.com/koobiq/angular-components/commit/1e2873b290115a0571075064e8a49c3ec1b6d7f6))
 * bug fix  **dropdown:** dynamic submenu rendering (#DS-3454) ([#573](https://github.com/koobiq/angular-components/issues/573)) ([1384d23](https://github.com/koobiq/angular-components/commit/1384d238483dd57cb9785d4b8998f5797df93c7f))
 * bug fix  **dropdown:** item caption color (#DS-3342) ([#570](https://github.com/koobiq/angular-components/issues/570)) ([f92149c](https://github.com/koobiq/angular-components/commit/f92149c5229568012bf95b0e812e877c22bc78d4))
 * bug fix  **select,tree-select:** placeholder states (#DS-3390) ([#580](https://github.com/koobiq/angular-components/issues/580)) ([bd64016](https://github.com/koobiq/angular-components/commit/bd64016cbc09c3203ca61bd923cb30f19de8af0b))
 * bug fix  **textarea:** save scroll position when out of viewport (#DS-2897) ([#564](https://github.com/koobiq/angular-components/issues/564)) ([e14c51f](https://github.com/koobiq/angular-components/commit/e14c51feffbe40397d2178dce9e0373b19b68c92))
 * bug fix  **tree:** selection by metaKey (#DS-3453) ([#575](https://github.com/koobiq/angular-components/issues/575)) ([c903202](https://github.com/koobiq/angular-components/commit/c903202f2fc57e10ccac24c235911b06e80847eb))
 * feature  **actions-panel:** added new KbqActionsPanelModule (#DS-3113) ([#519](https://github.com/koobiq/angular-components/issues/519)) ([da948f8](https://github.com/koobiq/angular-components/commit/da948f8643f52982a59cfec11f90e56fb9e06c30))
 * feature  **docs,icon:** updated koobiq/icons version (#DS-3411) ([#572](https://github.com/koobiq/angular-components/issues/572)) ([609aa95](https://github.com/koobiq/angular-components/commit/609aa956dd67fac111b7183826dbe3a16836c8fb))
 * feature  **experimental:** updated focus frame for form-field (#DS-3425) ([#568](https://github.com/koobiq/angular-components/issues/568)) ([1a2a29d](https://github.com/koobiq/angular-components/commit/1a2a29d76f8e469112ae886cc4a8fc3c35c83fa9))
 * feature  **filter-bar:** added Filter Bar (Platform) (#DS-3133) ([#470](https://github.com/koobiq/angular-components/issues/470)) ([4233d9b](https://github.com/koobiq/angular-components/commit/4233d9b8625e6b812cc1f38413081590cc71dfd7))
 * feature  **icon:** added input for icon name (#DS-3420) ([#574](https://github.com/koobiq/angular-components/issues/574)) ([323491b](https://github.com/koobiq/angular-components/commit/323491bfa162a9f09973a0ec2450c49ec55321ed))
 * feature  **overflow-items:** refactored to directive (#DS-3456) ([#576](https://github.com/koobiq/angular-components/issues/576)) ([339fe89](https://github.com/koobiq/angular-components/commit/339fe8944cc2199ba76812d878c651cf668838d0))

# 18.18.0 (2025-03-06)

### Koobiq

 * bug fix  **docs:** manual installation guide rewritten (#DS-3415) ([#560](https://github.com/koobiq/angular-components/issues/560)) ([434a285](https://github.com/koobiq/angular-components/commit/434a2854495fc09461581a601bd4cf053deb4fb0))
 * bug fix  **docs:** non-blocking CI steps on error (#DS-3404) ([#561](https://github.com/koobiq/angular-components/issues/561)) ([ad07386](https://github.com/koobiq/angular-components/commit/ad073860196c796f3095ddc3267fde6166eea994))
 * bug fix  **overflow-items:** infinite visibility update (#DS-3450) ([#567](https://github.com/koobiq/angular-components/issues/567)) ([9d17df5](https://github.com/koobiq/angular-components/commit/9d17df5f80a739e0058d0519a131c5ae8577fff0))
 * feature  **docs:** added examples for kbq-select-trigger and kbq-select-matcher (#DS-3397, #DS-3393) ([#563](https://github.com/koobiq/angular-components/issues/563)) ([c2eaced](https://github.com/koobiq/angular-components/commit/c2eaced215e2b46a02d1054c8668d595c475ef83))

# 18.17.0 (2025-03-03)

### Koobiq

 * feature  **docs:** added lang facetFilters for docsearch (#DS-3364) ([#558](https://github.com/koobiq/angular-components/issues/558)) ([b1fdd16](https://github.com/koobiq/angular-components/commit/b1fdd16b053c81ad900a5653f8cd11f50ed00ecc))
 * feature  **top-bar:** init component (#DS-3126) ([#525](https://github.com/koobiq/angular-components/issues/525)) ([bac92cb](https://github.com/koobiq/angular-components/commit/bac92cb6dcaced2a7410dfd337c2e7aab8f16d34))

## 18.16.1 (2025-02-28)

### Koobiq

 * bug fix  **docs:** recover docsearch (#DS-3364) ([#557](https://github.com/koobiq/angular-components/issues/557)) ([b816288](https://github.com/koobiq/angular-components/commit/b8162889e2397bcefca15f699b890157c4eacfa7))
 * bug fix  **docs:** welcome page image for design tokens (#DS-3360) ([#555](https://github.com/koobiq/angular-components/issues/555)) ([38a913e](https://github.com/koobiq/angular-components/commit/38a913eff4b56807c11d2e66daeacc00ed4b4a4a))

# 18.16.0 (2025-02-28)

### Koobiq

 * bug fix  **common:** show focus frame only when interacting with keyboard (#DS-1340) ([#543](https://github.com/koobiq/angular-components/issues/543)) ([b7cd4c5](https://github.com/koobiq/angular-components/commit/b7cd4c596caef3eadeeaea6b130608c5d5a8a521))
 * bug fix  **datepicker:** incorrect position for month and year selects (#DS-3427) ([#556](https://github.com/koobiq/angular-components/issues/556)) ([3e91ed9](https://github.com/koobiq/angular-components/commit/3e91ed964bba056a50726387558257e64006687b))
 * bug fix  **datepicker:** losing selected year (#DS-3396) ([#547](https://github.com/koobiq/angular-components/issues/547)) ([da74071](https://github.com/koobiq/angular-components/commit/da740712404a52d06d15ade13e76bb628ec7780b))
 * bug fix  **docs,link:** removed color section (#DS-3398) ([#551](https://github.com/koobiq/angular-components/issues/551)) ([260cf6e](https://github.com/koobiq/angular-components/commit/260cf6e16bee330e1cd65e86190b4023f59fa012))
 * bug fix  **docs:** restored select stackblitz examples (#DS-3330) ([#552](https://github.com/koobiq/angular-components/issues/552)) ([f8a8348](https://github.com/koobiq/angular-components/commit/f8a834830dd1c61b3524165f65a0e3eb6bfc1969))
 * bug fix  **input:** validation for kbqInputNumber is not working correctly (#DS-3379) ([#548](https://github.com/koobiq/angular-components/issues/548)) ([90574af](https://github.com/koobiq/angular-components/commit/90574afc2742225a5491338bc04e0ca069d64c6a))
 * bug fix  **modal:** styles for backdrop (#DS-3371) ([#550](https://github.com/koobiq/angular-components/issues/550)) ([ea0374d](https://github.com/koobiq/angular-components/commit/ea0374daeeeda6af12fc05c74155d35aca631bf1))
 * bug fix  **popover:** unexpected focus capture after closing (#DS-3159) ([#542](https://github.com/koobiq/angular-components/issues/542)) ([310cf22](https://github.com/koobiq/angular-components/commit/310cf22de14a6ba0fdd37ca461f755bd15cdbf38))
 * bug fix  **schematics:** ng-add resolved deps (#DS-3414) ([#546](https://github.com/koobiq/angular-components/issues/546)) ([cf06ba1](https://github.com/koobiq/angular-components/commit/cf06ba113b4c80b283e4de0dea66f612c219b187))
 * bug fix  **select:** frame for invalid state (#DS-3430) ([#554](https://github.com/koobiq/angular-components/issues/554)) ([8d67902](https://github.com/koobiq/angular-components/commit/8d67902034df73e18e8f044f1d2b4496a380c6f1))
 * bug fix  **tabs:** incomplete underline styles in tab-nav-bar (#DS-3416) ([#545](https://github.com/koobiq/angular-components/issues/545)) ([58f40e2](https://github.com/koobiq/angular-components/commit/58f40e2baab1205adc9a81e82963bc2e464b151a))
 * feature  **markdown:** bump marked version to 15 ([#553](https://github.com/koobiq/angular-components/issues/553)) ([86da2a6](https://github.com/koobiq/angular-components/commit/86da2a6497dfdfa0a96fd05c947331c53177222e))

# 18.15.0 (2025-02-21)

### Koobiq

 * bug fix  **button-toggle:** added 2px focus line for item (#DS-3136) ([#538](https://github.com/koobiq/angular-components/issues/538)) ([917d21a](https://github.com/koobiq/angular-components/commit/917d21aef401c757b336e6a30527d9ace92c14a0))
 * bug fix  **link:** pseudo. removed bottom border in disabled state (#DS-3262) ([#534](https://github.com/koobiq/angular-components/issues/534)) ([1d4a8c6](https://github.com/koobiq/angular-components/commit/1d4a8c66e568eb7a1662b663789779f691cb06bc))
 * bug fix  **select:** focus frame only for .cdk-keyboard-focused (#DS-2606) ([#537](https://github.com/koobiq/angular-components/issues/537)) ([0a1b900](https://github.com/koobiq/angular-components/commit/0a1b9004fbc5e1dc29c678be2fbcaa0a310cff04))
 * bug fix  **tabs:** missing underline in tab-nav-bar (#DS-3405) ([#540](https://github.com/koobiq/angular-components/issues/540)) ([9537a16](https://github.com/koobiq/angular-components/commit/9537a16fd7a8e67c9022a718a387133ad4013d4e))
 * bug fix  update licence ([65cb3c5](https://github.com/koobiq/angular-components/commit/65cb3c51a54c9c6d6d85312bbdb16be5a3723f2c))
 * feature  **button-toggle,visual:** removed hover from selected item (#DS-3278) ([#532](https://github.com/koobiq/angular-components/issues/532)) ([f627751](https://github.com/koobiq/angular-components/commit/f627751e10ddd9091207432d58af08f4061cba0c))
 * feature  **tree-select,select:** removed redundant constants (#DS-3298) ([#533](https://github.com/koobiq/angular-components/issues/533)) ([25454e7](https://github.com/koobiq/angular-components/commit/25454e748b5bb58d24df58779e859fbb5f067a7b))

# 18.14.0 (2025-02-18)

### Koobiq

 * bug fix  **common:** errors in SSR (#DS-3384) ([#531](https://github.com/koobiq/angular-components/issues/531)) ([3141b03](https://github.com/koobiq/angular-components/commit/3141b0352a9da03cd1d2786883f89d096fd31808))
 * bug fix  **common:** init focusMonitor in ngAfterViewInit (#DS-3368) ([#528](https://github.com/koobiq/angular-components/issues/528)) ([b576a46](https://github.com/koobiq/angular-components/commit/b576a46f30726f1dd732c417c244272a9729bb5b))
 * feature  **formatter:** added Türkmen locale (#DS-3302) ([#520](https://github.com/koobiq/angular-components/issues/520)) ([71118c7](https://github.com/koobiq/angular-components/commit/71118c79ed8752f7edade45c3a5d53c89f2435ab))
 * feature  **overflow-items:** added new KbqOverflowItemsModule (#DS-3113) ([#527](https://github.com/koobiq/angular-components/issues/527)) ([3cae73c](https://github.com/koobiq/angular-components/commit/3cae73c75c1d2e293ee0e9e7e3d8b67c086992ba))
 * feature  **popover,tooltip:** added adjusted arrow positioning (#DS-3369) ([#529](https://github.com/koobiq/angular-components/issues/529)) ([0e85e3e](https://github.com/koobiq/angular-components/commit/0e85e3e0c36ae953adb23b61d481a05c66f29292))

# 18.13.0 (2025-02-10)

### Koobiq

 * bug fix  **common:** added defaultOffsetY for popups (#DS-3205) ([#524](https://github.com/koobiq/angular-components/issues/524)) ([b772d0d](https://github.com/koobiq/angular-components/commit/b772d0dd74a26442ccbf08e84952a12755f90209))
 * bug fix  **docs,modal:** reveal modal examples section ([#523](https://github.com/koobiq/angular-components/issues/523)) ([721c3c5](https://github.com/koobiq/angular-components/commit/721c3c50c4d6301686ca0b6124032f99adaae934))
 * feature  **docs:** typography page actualization (#DS-2787) ([#517](https://github.com/koobiq/angular-components/issues/517)) ([cacb86c](https://github.com/koobiq/angular-components/commit/cacb86c728451b57740706d19429e6629140b7c5))
 * feature  init breadcrumbs component (#DS-2464) ([#497](https://github.com/koobiq/angular-components/issues/497)) ([0fed0ab](https://github.com/koobiq/angular-components/commit/0fed0ab2d947073db2f1d2b64e03ef39d6de0f59))
 * feature  **visual:** bg-less shade for colored alert background (#DS-3321) ([#511](https://github.com/koobiq/angular-components/issues/511)) ([40a63c9](https://github.com/koobiq/angular-components/commit/40a63c9db92dfaa286095047521662ba51009c3b))
 * feature  **visual:** border-radius in сombobox options (#DS-3290) ([#522](https://github.com/koobiq/angular-components/issues/522)) ([ef8a570](https://github.com/koobiq/angular-components/commit/ef8a570a9fc76aaeaf04fbca9c63482336174fb4))
 * feature  **visual:** removed legacy styling from optgroup-label (#DS-2652) ([#521](https://github.com/koobiq/angular-components/issues/521)) ([bbb1233](https://github.com/koobiq/angular-components/commit/bbb1233ed092105edbbedccb24bb2ae4c49e0847))

## 18.12.1 (2025-02-04)

### Koobiq

 * bug fix  **docs:** added missing CdkScrollable for DocsComponentViewerComponent (#DS-3361) ([#518](https://github.com/koobiq/angular-components/issues/518)) ([cc6d34e](https://github.com/koobiq/angular-components/commit/cc6d34ea49f0a5e3fe554f850745080743f28500))

# 18.12.0 (2025-02-03)

### Koobiq

 * bug fix  **file-upload:** added invalid empty state (#DS-3168) ([#505](https://github.com/koobiq/angular-components/issues/505)) ([e2ccb92](https://github.com/koobiq/angular-components/commit/e2ccb92ff9fd5271877a8d1b99e072053f6ced4e))
 * bug fix  **input:** updated hint typography from text-normal-medium to text-normal (#DS-3189) ([#508](https://github.com/koobiq/angular-components/issues/508)) ([d61aade](https://github.com/koobiq/angular-components/commit/d61aadee0e28f4ddee5a6a84ceca9eae318d5807))
 * bug fix  **scrollbar:** select dropdowns do not scroll with the field (#DS-3308) ([#507](https://github.com/koobiq/angular-components/issues/507)) ([c1f56ba](https://github.com/koobiq/angular-components/commit/c1f56baeaab8a1422f06358128b2edc625844149))
 * bug fix  **tree-select:** color for kbq-select-search-empty-result (#DS-3138) ([#509](https://github.com/koobiq/angular-components/issues/509)) ([44751b0](https://github.com/koobiq/angular-components/commit/44751b0199c582381f88c64556b75711550f9fc6))
 * bug fix  **tree-select:** delete unused code (#DS-3275) ([#503](https://github.com/koobiq/angular-components/issues/503)) ([1fcada4](https://github.com/koobiq/angular-components/commit/1fcada431d817a6008f06b8a56cdf92294723494))
 * feature  **modal:** injector for modal (#DS-3025) ([#510](https://github.com/koobiq/angular-components/issues/510)) ([78be3f8](https://github.com/koobiq/angular-components/commit/78be3f87d35a424c726c724dcdd83757e80d16d2))
 * feature  **toast:** migrated module to standalone (#DS-3328) ([#513](https://github.com/koobiq/angular-components/issues/513)) ([83ffa1b](https://github.com/koobiq/angular-components/commit/83ffa1b5883355189fcc2c8598a97746a132b661))

# 18.11.0 (2025-01-21)

### Koobiq

 * bug fix  **docs:** injected locale service for stackblitz example (#DS-3291) ([#498](https://github.com/koobiq/angular-components/issues/498)) ([0c7dac7](https://github.com/koobiq/angular-components/commit/0c7dac7446f1958ddcb36c301d836ebc15f6516d))
 * bug fix  **experimental:** form-field focus (#DS-3273) ([#490](https://github.com/koobiq/angular-components/issues/490)) ([6ff773d](https://github.com/koobiq/angular-components/commit/6ff773d5407db7cdfd9e7a0a72765c912bdcc1da))
 * bug fix  **experimental:** form-field selectors ([#480](https://github.com/koobiq/angular-components/issues/480)) ([0bb7dea](https://github.com/koobiq/angular-components/commit/0bb7deaf161f896f88f8eacad6de2c24259f308b))
 * bug fix  **form-field:** focus state in shadowRoot (#DS-3280) ([#495](https://github.com/koobiq/angular-components/issues/495)) ([ea20bc3](https://github.com/koobiq/angular-components/commit/ea20bc3fd44135476ceaa30a1540f44b15c25fe6))
 * bug fix  **loader-overlay:** typeError in mc-loader-overlay (#DS-3226) ([#494](https://github.com/koobiq/angular-components/issues/494)) ([ec455dd](https://github.com/koobiq/angular-components/commit/ec455dd0585cf0e0910f0bc985d26adfc2492b0a))
 * bug fix  **modal:** added modal-data token to public-api (#DS-3044) ([#488](https://github.com/koobiq/angular-components/issues/488)) ([fb7f58f](https://github.com/koobiq/angular-components/commit/fb7f58f4122ba2d02a4656c69e2891e0c555f039))
 * bug fix  **select:** dropdown positioning and sizing (#DS-3234)  ([#485](https://github.com/koobiq/angular-components/issues/485)) ([f1fbe69](https://github.com/koobiq/angular-components/commit/f1fbe697ee54b6f8bf150b5c2b5c6c38533100d0))
 * bug fix  **sidepanel:** disable capturing focus without backdrop (#DS-3073) ([#504](https://github.com/koobiq/angular-components/issues/504)) ([7f4841f](https://github.com/koobiq/angular-components/commit/7f4841fadf10f1cac4b0675087db0b5c019fff38))
 * bug fix  **tooltip:** tooltips inside select options (#DS-3252) ([#500](https://github.com/koobiq/angular-components/issues/500)) ([e2be788](https://github.com/koobiq/angular-components/commit/e2be788be8d1d2f67bd01df98c521e94aab47122))
 * bug fix  **tree-select:** emit selectionChange event on clear (#DS-3292) ([#501](https://github.com/koobiq/angular-components/issues/501)) ([4643c34](https://github.com/koobiq/angular-components/commit/4643c345ca19ee1d288cb7e3d210a0dddda84af3))
 * bug fix  **tree-select:** multiple focus frames in options (#DS-3135) ([#499](https://github.com/koobiq/angular-components/issues/499)) ([d179f8f](https://github.com/koobiq/angular-components/commit/d179f8fcb4a854e1bf953813bd2fd3f9eb3c8697))
 * feature  **code-block:** refactored KbqCodeBlockModule (#DS-3175) ([#478](https://github.com/koobiq/angular-components/issues/478)) ([92b870d](https://github.com/koobiq/angular-components/commit/92b870dcfbc8a7114aaa78b61b06bad3b0c6539a))
 * feature  **docs:** added example with user data in toast (#DS-3122) ([#487](https://github.com/koobiq/angular-components/issues/487)) ([589044e](https://github.com/koobiq/angular-components/commit/589044e85364171db79d4d39a2f87f51844d5fca))
 * feature  **experimental:** added utility provider functions ([#492](https://github.com/koobiq/angular-components/issues/492)) ([bd8197e](https://github.com/koobiq/angular-components/commit/bd8197e87f36304df73627d9561d67b4483d5911))
 * feature  **timezone:** select search fix (#DS-3213)  ([#479](https://github.com/koobiq/angular-components/issues/479)) ([78a05c9](https://github.com/koobiq/angular-components/commit/78a05c9733237c96122100bab437baf1bc294998))
 * feature  **timezone:** set panelWidth to 'auto', panelMinWidth to '640' by default (#DS-3186)  ([#472](https://github.com/koobiq/angular-components/issues/472)) ([b64ebb9](https://github.com/koobiq/angular-components/commit/b64ebb93ec0229755b505c323c6f2f96c3dde4ab))

# 18.10.0 (2024-12-11)

### Cdk

 * bug fix  resolve event target within shadow-root (#DS-2632) ([#475](https://github.com/koobiq/angular-components/issues/475)) ([b41f2ea](https://github.com/koobiq/angular-components/commit/b41f2ea5d0f36d86d31397ed72a7073438ecac09))

### Koobiq

 * bug fix  **docs:** added build-tokens script missing transform ([#474](https://github.com/koobiq/angular-components/issues/474)) ([f1b873b](https://github.com/koobiq/angular-components/commit/f1b873b1a14ebc36c96432cf67997390d4b73b18))
 * bug fix  **sidepanel:** prevent capturing focus on initialization without backdrop (#DS-3073) ([#471](https://github.com/koobiq/angular-components/issues/471)) ([bf0f569](https://github.com/koobiq/angular-components/commit/bf0f569fa80f14157f7814102b8868c10d5b82dc))
 * feature  **docs:** design-tokens page (#DS-2997) ([#468](https://github.com/koobiq/angular-components/issues/468)) ([44f09b4](https://github.com/koobiq/angular-components/commit/44f09b42cdc1d443e986ab996b3fb9e23617fafa))
 * feature  **form-field:** autofill backgrounds (#DS-2873) ([#476](https://github.com/koobiq/angular-components/issues/476)) ([16e43f6](https://github.com/koobiq/angular-components/commit/16e43f66fdd105fa4275265aaf7ef1f8b518ed4e))
 * feature  **markdown:** code with links styles (#DS-3218) ([#473](https://github.com/koobiq/angular-components/issues/473)) ([3605e00](https://github.com/koobiq/angular-components/commit/3605e0067087c7853ff2097b025d29381cc77105))

## 18.9.1 (2024-12-04)

### Koobiq

 * bug fix  **common:** support SSR (#DS-3147) ([#465](https://github.com/koobiq/angular-components/issues/465)) ([c29f62b](https://github.com/koobiq/angular-components/commit/c29f62bd1a5b05bd89fc30dbe2f45775127bed6d))
 * bug fix  **dl:** last element margin (#DS-3207) ([#467](https://github.com/koobiq/angular-components/issues/467)) ([98f76b7](https://github.com/koobiq/angular-components/commit/98f76b7a9eab912adf0f074cfdae0e2633aa3c00))
 * bug fix  **docs,tags:** add missing FormsModule to enable correct tag addition (#DS-3109) ([#461](https://github.com/koobiq/angular-components/issues/461)) ([e81a79d](https://github.com/koobiq/angular-components/commit/e81a79d9f9dfba20a4e9787adb7392fe28e99c0e))
 * bug fix  **file-upload:** link in upload error (#DS-2971)  ([#460](https://github.com/koobiq/angular-components/issues/460)) ([d998b89](https://github.com/koobiq/angular-components/commit/d998b8911017ef7a8f8c450762092392e19dd063))
 * bug fix  **form-field:** add missing tokens for hint (#DS-3188)  ([#463](https://github.com/koobiq/angular-components/issues/463)) ([c8ad1bc](https://github.com/koobiq/angular-components/commit/c8ad1bc184a0a7eca66696c97becf29e0c65e2c5))
 * bug fix  **forms:** vertical form label padding bottom (#DS-2717) ([#459](https://github.com/koobiq/angular-components/issues/459)) ([b17619e](https://github.com/koobiq/angular-components/commit/b17619e8569570f85a4a734b22b526f5210a4eb4))
 * bug fix  **icon:** changed default icon color (#DS-3081) ([#440](https://github.com/koobiq/angular-components/issues/440)) ([1a0ff5c](https://github.com/koobiq/angular-components/commit/1a0ff5c9514b04dc58ad29aafbe20987514a8735))
 * bug fix  **popover:** footer z-index if shadow (#DS-3204)  ([#466](https://github.com/koobiq/angular-components/issues/466)) ([7035c36](https://github.com/koobiq/angular-components/commit/7035c36c5918ff7c000fc6e25b9ff7ec1c3c4256))
 * bug fix  **popover:** header z-index fix (#DS-3095) ([#464](https://github.com/koobiq/angular-components/issues/464)) ([a8b9326](https://github.com/koobiq/angular-components/commit/a8b932650de8d022bdc96eb232964c0032fc5deb))

# 18.9.0 (2024-11-29)

### Koobiq

 * bug fix  **perf:** components tokens usage optimization (#DS-3117) ([#453](https://github.com/koobiq/angular-components/issues/453)) ([d53c76f](https://github.com/koobiq/angular-components/commit/d53c76f195a26b92cbcddcb4ad3895055dd6caaf))
 * bug fix  **select:** customMatcher error (#DS-3179) ([#457](https://github.com/koobiq/angular-components/issues/457)) ([802fc41](https://github.com/koobiq/angular-components/commit/802fc41220aca51e40912cc02d69d8c6e5665169))
 * feature  **code-block:** removed ngx-highlightjs dependency (#DS-3043) ([#455](https://github.com/koobiq/angular-components/issues/455)) ([4a252f8](https://github.com/koobiq/angular-components/commit/4a252f8bc3af231e8c006fcba13ae8141cf854e2))
 * feature  **link:** new icon for external link (#DS-3020) ([#451](https://github.com/koobiq/angular-components/issues/451)) ([1144f99](https://github.com/koobiq/angular-components/commit/1144f99733f19814808874fc40493a3c1a6dea3f))
 * feature  **scrollbar:** removed overlayscrollbars from dependencies (#DS-2982) ([#456](https://github.com/koobiq/angular-components/issues/456)) ([e9aaac1](https://github.com/koobiq/angular-components/commit/e9aaac17db021da4a4ea920fdbb1639540cff3f2))
 * feature  **select:** added support for panel width customization (#DS-2922) ([#447](https://github.com/koobiq/angular-components/issues/447)) ([db0dd2a](https://github.com/koobiq/angular-components/commit/db0dd2a1dbe91a3e319adc2179d1ab15fd5b9495))
 * feature  **visual:** updated border-radius for list components (#DS-2171) ([#454](https://github.com/koobiq/angular-components/issues/454)) ([26ed111](https://github.com/koobiq/angular-components/commit/26ed111f32a90e3e5e3523b92f5e08ef9462c175))

# 18.8.0 (2024-11-26)

### Koobiq

 * bug fix  **chore,schematics:** schematics bundle imports ([#449](https://github.com/koobiq/angular-components/issues/449)) ([1513ea4](https://github.com/koobiq/angular-components/commit/1513ea46a0727fb1ade0027649603f527fe1f418))
 * bug fix  **chore:** updated date-related packages versions (#DS-3128) ([#448](https://github.com/koobiq/angular-components/issues/448)) ([0473a4b](https://github.com/koobiq/angular-components/commit/0473a4b0f816a1e588c404ff554ec9f843c61f4c))
 * bug fix  **common:** unable to get overlay element in shadowRoot (#DS-3157) ([#450](https://github.com/koobiq/angular-components/issues/450)) ([ab6eec4](https://github.com/koobiq/angular-components/commit/ab6eec480c300464fc152d7e6f264399261e28b8))
 * feature  **tabs:** added pagination for KbqTabNavBar (#DS-3105) ([#431](https://github.com/koobiq/angular-components/issues/431)) ([c2c8e30](https://github.com/koobiq/angular-components/commit/c2c8e30cbd96f9d57e2c13af67044e360bd4c0bd))

# 18.7.0 (2024-11-21)

### Koobiq

 * bug fix  **docs:** missing icon in "badge content" example ([#444](https://github.com/koobiq/angular-components/issues/444)) ([324d70b](https://github.com/koobiq/angular-components/commit/324d70b5841cfc909b4e9f2c7c67691967d12200))
 * feature  **schematics:** added migration script for product-icons (#DS-3124) ([#434](https://github.com/koobiq/angular-components/issues/434)) ([375b676](https://github.com/koobiq/angular-components/commit/375b6766d05fade6108affb9a08b6da7be2fbd33))

# 18.6.0 (2024-11-20)

### Koobiq

 * bug fix  **dropdown:** icon in disabled state (#DS-3081) ([#430](https://github.com/koobiq/angular-components/issues/430)) ([ec38384](https://github.com/koobiq/angular-components/commit/ec383847e8360117425cd77d65ba1aed4060b418))
 * bug fix  typography token mixin name ([#439](https://github.com/koobiq/angular-components/issues/439)) ([fc367c5](https://github.com/koobiq/angular-components/commit/fc367c54348d2d8cd18bced5fc8dc7897018f7ab))
 * bug fix  **visual:** md-typography styles prefix ([#438](https://github.com/koobiq/angular-components/issues/438)) ([d5a353a](https://github.com/koobiq/angular-components/commit/d5a353a5589f5ac11ca2903599b314e5074d165c))
 * feature  **badge:** added contrast color (#DS-3079) ([#441](https://github.com/koobiq/angular-components/issues/441)) ([19e31ff](https://github.com/koobiq/angular-components/commit/19e31ff511fccc28d972d4cdf302df74d24f7b7f))
 * feature  **visual:** cleanup old tokens (#DS-3071) ([#428](https://github.com/koobiq/angular-components/issues/428)) ([1e74156](https://github.com/koobiq/angular-components/commit/1e74156dbfe58c4a71cda750157a5bc083518a79))

## 18.5.3 (2024-11-12)

### Koobiq

 * bug fix  **button:** buttons padding fixes (#DS-3103) ([#426](https://github.com/koobiq/angular-components/issues/426)) ([a5e3a53](https://github.com/koobiq/angular-components/commit/a5e3a530b3b25a87d0a9d4acc37b997e02229aef))
 * bug fix  **toast:** close-button margin (#DS-3116) ([#425](https://github.com/koobiq/angular-components/issues/425)) ([135efd8](https://github.com/koobiq/angular-components/commit/135efd8ed5b6abbcc369ffbdacb31ca6ce317f8d))

## 18.5.2 (2024-11-11)

### Koobiq

 * bug fix  **docs:** badge article edits after proofreading (#DS-3008) ([#423](https://github.com/koobiq/angular-components/issues/423)) ([68556be](https://github.com/koobiq/angular-components/commit/68556be30f3188185c58b291c7aa0c0afd9489ec))
 * bug fix  normal radio vertical gap ([#424](https://github.com/koobiq/angular-components/issues/424)) ([57a8ee4](https://github.com/koobiq/angular-components/commit/57a8ee4e471615e9637ff9fc77c2df2ddc486f62))

## 18.5.1 (2024-11-08)

### Koobiq

 * bug fix  **docs:** navbar example styles ([#419](https://github.com/koobiq/angular-components/issues/419)) ([c205713](https://github.com/koobiq/angular-components/commit/c2057133cdc5cacb6608b673f3c534e1b23e4d9f))

# 18.5.0 (2024-11-07)

### Koobiq

 * bug fix  **datepicker:** trackBy function (#DS-3096) ([#416](https://github.com/koobiq/angular-components/issues/416)) ([db9ad11](https://github.com/koobiq/angular-components/commit/db9ad118d75950500d8c257143a07e550f8babf5))
 * bug fix  **docs:** tabs article (#DS-2999) ([#389](https://github.com/koobiq/angular-components/issues/389)) ([02c16f9](https://github.com/koobiq/angular-components/commit/02c16f9f061389a54d438e5092d874dbef720979))
 * bug fix  **loader-overlay:** align border-radius with parentElement (#DS-2734) ([#405](https://github.com/koobiq/angular-components/issues/405)) ([59cba4a](https://github.com/koobiq/angular-components/commit/59cba4a8deac4962fc56d47c9b192bbaadc4febf))
 * bug fix  **tree,icon:** aligned icons color with design (#DS-2875) ([#411](https://github.com/koobiq/angular-components/issues/411)) ([b50d2d1](https://github.com/koobiq/angular-components/commit/b50d2d12486244cc0aaab6e3a60f91bd4407c930))
 * bug fix  **visual:** removed component tokens usage from code (#DS-2996) ([#387](https://github.com/koobiq/angular-components/issues/387)) ([3d02f2f](https://github.com/koobiq/angular-components/commit/3d02f2f5070aa97f544b10adfca993a18501ab23))
 * bug fix  **visual:** removed unused scss utils ([#400](https://github.com/koobiq/angular-components/issues/400)) ([3bb7d03](https://github.com/koobiq/angular-components/commit/3bb7d03bff666c0b7de2829cef437562a24ee2d7))
 * bug fix  **visual:** replaced component typography tokens with global tokens ([#399](https://github.com/koobiq/angular-components/issues/399)) ([04bf8a3](https://github.com/koobiq/angular-components/commit/04bf8a333e51ce224fea5ee15b28fe4ec04b0be3))
 * feature  **docs:** bootstrap standalone examples ([#415](https://github.com/koobiq/angular-components/issues/415)) ([942b844](https://github.com/koobiq/angular-components/commit/942b84441f517fdc678038ac52b3319f169584ec))
 * feature  **markdown:** removed marked from peerDependencies, mirgrated KbqMarkdownModule to standalone (#DS-3049) ([#393](https://github.com/koobiq/angular-components/issues/393)) ([db5ad7f](https://github.com/koobiq/angular-components/commit/db5ad7fee1a0734e25ee26ed1ca728eb3e7682a8))
 * feature  **schematics:** removed marked ([#407](https://github.com/koobiq/angular-components/issues/407)) ([51a06b7](https://github.com/koobiq/angular-components/commit/51a06b7308cfb339cd4649d6790612d3e07b9034))

## 18.4.1 (2024-10-31)

### Koobiq

 * bug fix  **formatter:** added impure pipes (#DS-2612) ([#385](https://github.com/koobiq/angular-components/issues/385)) ([5e2278e](https://github.com/koobiq/angular-components/commit/5e2278e2156a23a4aed6ba2afed5651aabc6aab6))
 * bug fix  **visual:** added missing tokens ([#401](https://github.com/koobiq/angular-components/issues/401)) ([33fc65b](https://github.com/koobiq/angular-components/commit/33fc65bbefa7d9dfeedea5cf6b768f4f81ad995d))

# 18.4.0 (2024-10-31)

### Koobiq

 * bug fix  **icon:** empty state (#DS-3028) ([#383](https://github.com/koobiq/angular-components/issues/383)) ([decd280](https://github.com/koobiq/angular-components/commit/decd280f50118f82287a1ec59e6e70d8ce4ec12e))
 * bug fix  **navbar:** title font style (#DS-3023) ([#394](https://github.com/koobiq/angular-components/issues/394)) ([1952c34](https://github.com/koobiq/angular-components/commit/1952c34dcf5a2403919d2e07e7537ea3715d5c97))
 * feature  **code-block, timezone:** localizability for code-block, timezone (#DS-2214) ([#367](https://github.com/koobiq/angular-components/issues/367)) ([9d0d519](https://github.com/koobiq/angular-components/commit/9d0d5191c1fbe14ad21048bbf26e08eacf57ed86))
 * feature  **docs,core:** sync theme selectors in themeService with design-tokens package (#DS-3004) ([#382](https://github.com/koobiq/angular-components/issues/382)) ([2fd11a9](https://github.com/koobiq/angular-components/commit/2fd11a971ea1bdd70b51c036a5fdaf5c09a39f14))
 * feature  **docs:** updated docs for theming (#DS-2622) ([#381](https://github.com/koobiq/angular-components/issues/381)) ([48bfa48](https://github.com/koobiq/angular-components/commit/48bfa4887a365fb9a1fa2a23057f8b66ef6db9f5))
 * feature  **file-upload:** separated validation from file-upload (#DS-2554) ([#377](https://github.com/koobiq/angular-components/issues/377)) ([7581e1e](https://github.com/koobiq/angular-components/commit/7581e1e87bef6dddfd5671c26389846aded3d776))
 * feature  **tooltip:** added method showForElement (#DS-3027) ([#386](https://github.com/koobiq/angular-components/issues/386)) ([cb4351f](https://github.com/koobiq/angular-components/commit/cb4351ff1bbc411d96bff98d4cc7b1dec7250ab6))
 * feature  updated tokens for shadows in our components ([#388](https://github.com/koobiq/angular-components/issues/388)) ([d7eb9a8](https://github.com/koobiq/angular-components/commit/d7eb9a8a4981c92cefd62c4b1737ef4d9ef62d90))

# 18.3.0 (2024-10-22)

### Koobiq

 * bug fix  **docs:** updated article content after review for accordion page ([#371](https://github.com/koobiq/angular-components/issues/371)) ([b6503d0](https://github.com/koobiq/angular-components/commit/b6503d0a7b2c2aedd7548e84bc1e1488c95d6ec6))
 * bug fix  **file-upload:** mark single upload with kbq-error on hasError = tru… ([#372](https://github.com/koobiq/angular-components/issues/372)) ([4e120f6](https://github.com/koobiq/angular-components/commit/4e120f63088e1f4507af5dc8a7f3a74b8d09d449))
 * bug fix  **number-input:** errors in "number-input" without localeService (#DS-3016) ([#378](https://github.com/koobiq/angular-components/issues/378)) ([909dd6b](https://github.com/koobiq/angular-components/commit/909dd6b5bc8e2499361c6b6a32249d37a73e0c17))
 * feature  added experimental form-field (#DS-2838) ([#288](https://github.com/koobiq/angular-components/issues/288)) ([bf1cf30](https://github.com/koobiq/angular-components/commit/bf1cf3003a52d4e69b2748e7454b2cc541a06d73))
 * feature  **experimental:** added special selectors for experimental form-field components ([#379](https://github.com/koobiq/angular-components/issues/379)) ([18a9825](https://github.com/koobiq/angular-components/commit/18a982505057fb22c00219b3623756bb2da4a396))
 * feature  **input:** added property [integer] (#DS-1915) ([#375](https://github.com/koobiq/angular-components/issues/375)) ([0745c16](https://github.com/koobiq/angular-components/commit/0745c16dbab79038f45ffe29397ab3c2a16c161c))

## 18.2.1 (2024-10-18)

### Koobiq

 * bug fix  **docs:** Badge article typos (#DS-3008) ([#370](https://github.com/koobiq/angular-components/issues/370)) ([e8708f6](https://github.com/koobiq/angular-components/commit/e8708f659e4c2722e2d23e7eb7bd9aa96c35d030))
 * bug fix  **docs:** revert constant for docs number ([15f519a](https://github.com/koobiq/angular-components/commit/15f519adb81a9c438a681caf5f74411a16a0556f))
 * bug fix  update formatter and adapter (#DS-2903) ([1cb3975](https://github.com/koobiq/angular-components/commit/1cb3975ead907a50fc4d507760398a09e664ca35))
 * feature  migrated to takeUntilDestroyed (#DS-2784) ([#240](https://github.com/koobiq/angular-components/issues/240)) ([d133bd9](https://github.com/koobiq/angular-components/commit/d133bd931ea067b82c0525a703e225ad6f725a3d))

# 18.2.0 (2024-10-16)

### Koobiq

 * bug fix  **accordion:** additional fixes (#DS-2984) ([#369](https://github.com/koobiq/angular-components/issues/369)) ([6e36e1c](https://github.com/koobiq/angular-components/commit/6e36e1c028c53179f0d308a5f92c1ab159d02ccc))
 * bug fix  **alert:** aligned close button according to design (#DS-2886) ([#356](https://github.com/koobiq/angular-components/issues/356)) ([63c92d2](https://github.com/koobiq/angular-components/commit/63c92d2dca87293d4a68d7b136f51b0e5f68637c))
 * bug fix  **layout:** removed map.get from properties used in styles (#DS-2972) ([#365](https://github.com/koobiq/angular-components/issues/365)) ([978caa2](https://github.com/koobiq/angular-components/commit/978caa2c055d990317604b27fc041c0b496b3755))
 * bug fix  **schematics:** added radix-ng to init ([#363](https://github.com/koobiq/angular-components/issues/363)) ([42f09ff](https://github.com/koobiq/angular-components/commit/42f09ffb2f8d979de7817ce83910a31b56aed272))
 * bug fix  **tabs:** underline dark theme support (#DS-2961) ([#359](https://github.com/koobiq/angular-components/issues/359)) ([14ae5e8](https://github.com/koobiq/angular-components/commit/14ae5e8924e590fa022329bab2438757b0a3d364))
 * feature  added accordion (#DS-2932) ([#341](https://github.com/koobiq/angular-components/issues/341)) ([9097c91](https://github.com/koobiq/angular-components/commit/9097c91aad73d05a40762054823aa065b89b0740))
 * feature  **docs,dropdown:** set button to active on dropdown opened (#DS-2709) ([#358](https://github.com/koobiq/angular-components/issues/358)) ([11af6b4](https://github.com/koobiq/angular-components/commit/11af6b4373ba742c918a1106fb6b36adfb7b3846))
 * feature  **docs:** badges examples (#DS-2639) ([#364](https://github.com/koobiq/angular-components/issues/364)) ([aa71fdc](https://github.com/koobiq/angular-components/commit/aa71fdc5787ff4173b49af674c39cd14b358d844))
 * feature  **docs:** updated 6 covers for our welcome page ([#368](https://github.com/koobiq/angular-components/issues/368)) ([77e75e0](https://github.com/koobiq/angular-components/commit/77e75e07084379a0a6b6b30879e966c649724012))
 * feature  **modal:** added shadows on scroll/overflow (#DS-2892) ([#361](https://github.com/koobiq/angular-components/issues/361)) ([a4e3743](https://github.com/koobiq/angular-components/commit/a4e37434ed267b5e1af6483339650d4683c88244))
 * feature  **tabs:** full custom tab labels examples (#DS-2977) ([#362](https://github.com/koobiq/angular-components/issues/362)) ([0ce11d7](https://github.com/koobiq/angular-components/commit/0ce11d7c31b3c23f1bba534a1e860e7eed918cef))

# 18.1.0 (2024-10-09)

### Koobiq

 * bug fix  **docs:** corrected system-dependent theme selection on startup (#DS-2952) ([#349](https://github.com/koobiq/angular-components/issues/349)) ([6481970](https://github.com/koobiq/angular-components/commit/64819707c123406ac3b4e218974a5662e36b7515))
 * bug fix  **docs:** menu tab icon fixed (#DS-2926)  ([#331](https://github.com/koobiq/angular-components/issues/331)) ([b70a5fd](https://github.com/koobiq/angular-components/commit/b70a5fdab9ffdfd4783253b7ffff363873426c63))
 * bug fix  **hint:** password hints fixes (#DS-2914) ([#339](https://github.com/koobiq/angular-components/issues/339)) ([1d69a7b](https://github.com/koobiq/angular-components/commit/1d69a7b2d73e5b41a7a869154023b87a1e0fab37))
 * bug fix  **input:** fractional value not displayed after initialization (#DS-2633) ([#337](https://github.com/koobiq/angular-components/issues/337)) ([6cb89f6](https://github.com/koobiq/angular-components/commit/6cb89f6972f16ca131532f681d1173d8a9c773e0))
 * bug fix  **modal:** close button in kbq-modal-title (#DS-2931) ([#355](https://github.com/koobiq/angular-components/issues/355)) ([7d09ca9](https://github.com/koobiq/angular-components/commit/7d09ca9283c4c52363882938d3626cc4220ea0db))
 * bug fix  sandbox polyfills and tsconfigs ([#330](https://github.com/koobiq/angular-components/issues/330)) ([732e371](https://github.com/koobiq/angular-components/commit/732e3712f514cd26cb2e29c39a7740172ee2891b))
 * bug fix  **stackblitz:** corrected styles of examples  (#DS-2933) ([#348](https://github.com/koobiq/angular-components/issues/348)) ([44c38b8](https://github.com/koobiq/angular-components/commit/44c38b85c7b8b35b3cc3a8c84bdac30c7a26a97f))
 * bug fix  **timezone:** added missing tokens ([#353](https://github.com/koobiq/angular-components/issues/353)) ([f6c5eed](https://github.com/koobiq/angular-components/commit/f6c5eed50907e43bbe9124b95b2d2a6517db353c))
 * bug fix  **tree:** mouse click selection generates extra event (#DS-2900) ([#332](https://github.com/koobiq/angular-components/issues/332)) ([c5b07a3](https://github.com/koobiq/angular-components/commit/c5b07a3953300edc7ba7d1fd09ae48a755061e43))
 * bug fix  **typography:** added .text-big-medium, .text-normal-medium and .text-compact-medium ([#345](https://github.com/koobiq/angular-components/issues/345)) ([a515f08](https://github.com/koobiq/angular-components/commit/a515f082ee7ec540bf4f2a6d3c075bfc11da3d37))
 * bug fix  updated stackblitz files ([#323](https://github.com/koobiq/angular-components/issues/323)) ([f8937ea](https://github.com/koobiq/angular-components/commit/f8937eacc56df00aed16cad7fa0e57f505b84094))
 * feature  **docs:** removed core-js polyfills ([#325](https://github.com/koobiq/angular-components/issues/325)) ([2589267](https://github.com/koobiq/angular-components/commit/2589267eea553a1df15ce40081bce2f45e25d2a7))
 * feature  **docs:** tabs examples (#DS-2907) ([#329](https://github.com/koobiq/angular-components/issues/329)) ([f4e8bad](https://github.com/koobiq/angular-components/commit/f4e8badf28c088ecaff203457f38aaf85c7bb139))
 * feature  **icon:** migrated to standalone ([#333](https://github.com/koobiq/angular-components/issues/333)) ([53457cb](https://github.com/koobiq/angular-components/commit/53457cb51f95995c4fb2c31836ebfba60d0616e9))
 * feature  **tabs:** active tab underline transition (#DS-2935)  ([#343](https://github.com/koobiq/angular-components/issues/343)) ([3e41a1d](https://github.com/koobiq/angular-components/commit/3e41a1de1bdf7cd7501bdd59265594e3a4c4d1eb))
 * feature  **tabs:** new bordered tabs (#DS-2904)  ([#328](https://github.com/koobiq/angular-components/issues/328)) ([5414245](https://github.com/koobiq/angular-components/commit/5414245b70e2c490e6d89e5dfceca0f361e9688b))
 * feature  **tooltip:** added parameter kbqRelativeToPointer (#DS-2864) ([#326](https://github.com/koobiq/angular-components/issues/326)) ([3b09b96](https://github.com/koobiq/angular-components/commit/3b09b9621527591e7af3248e8a183d12cb9f48b9))
 * feature  **tooltip:** migrated to standalone ([#334](https://github.com/koobiq/angular-components/issues/334)) ([97721d6](https://github.com/koobiq/angular-components/commit/97721d62b2a32e7eeeee23d0a3060ada9208a565))
 * feature  updated angular dependencies to 18.2.6, updated stackblitz configs ([#322](https://github.com/koobiq/angular-components/issues/322)) ([d1c7e22](https://github.com/koobiq/angular-components/commit/d1c7e22aa4e8699c021897cea00c0ebc460d6623))

# 18.0.0 (2024-09-27)

### Koobiq

 * bug fix  **list:** multiple selection by keyboard on macos (#DS-2908) ([#309](https://github.com/koobiq/angular-components/issues/309)) ([722886f](https://github.com/koobiq/angular-components/commit/722886fcd12d0ac2cdd08b006373afad917819ac))
 * bug fix  **navbar:** kbq-vertical-navbar does not apply design-tokens (#DS-2911) ([#318](https://github.com/koobiq/angular-components/issues/318)) ([0bff8d0](https://github.com/koobiq/angular-components/commit/0bff8d01bdb1cdc13da4a68e97e7b5bd8072942c))
 * feature  angular 18 (#DS-2894) ([#298](https://github.com/koobiq/angular-components/issues/298)) ([9974ebf](https://github.com/koobiq/angular-components/commit/9974ebf0a88a7dd81b9176ff0726a106a3444aa1))
 * feature  **icons:** new icons pack (#DS-2567) ([#86](https://github.com/koobiq/angular-components/issues/86)) ([b392539](https://github.com/koobiq/angular-components/commit/b39253915bbc13919e460c7bdb8df3ddccf8a137))
 * feature  **scrollbar:** updated docs and migrated to standalone (#DS-2899) ([#307](https://github.com/koobiq/angular-components/issues/307)) ([b9c6695](https://github.com/koobiq/angular-components/commit/b9c6695b2210981d51d755b39389200215ff0a12))
 * feature  updated CI dependencies ([#313](https://github.com/koobiq/angular-components/issues/313)) ([528ef95](https://github.com/koobiq/angular-components/commit/528ef95bbaf3a07fa167f953360dc2df2bb74702))
 * feature  updated Koobiq icons to 9.1 ([0e86c64](https://github.com/koobiq/angular-components/commit/0e86c64f4d764fc9cd65f36a17bcfa202bccb7c5))
 * feature  **visual,docs:** moved from sass vars to css-vars ([#296](https://github.com/koobiq/angular-components/issues/296)) ([fbb9756](https://github.com/koobiq/angular-components/commit/fbb97562ed757a359b22a337d546dddc0eb457bc))

# 17.8.0 (2024-09-25)

### Koobiq

 * bug fix  **tooltip:** tooltip in navbar (#DS-2909) ([#308](https://github.com/koobiq/angular-components/issues/308)) ([274a67f](https://github.com/koobiq/angular-components/commit/274a67f2e9c0f078e7fe612708abc71b6d8a1e27))
 * feature  migrate on booleanAttribute (#DS-2905) ([#301](https://github.com/koobiq/angular-components/issues/301)) ([97fc8e1](https://github.com/koobiq/angular-components/commit/97fc8e16d9f99117aff02af29ab2db775f0c98a0))

## 17.7.2 (2024-09-24)

### Koobiq

 * bug fix  **docs,cli,scrolling:** stick to specific scrollbar lib version (#DS-2899) ([#302](https://github.com/koobiq/angular-components/issues/302)) ([2a72788](https://github.com/koobiq/angular-components/commit/2a7278856bb6275d4246c3b66c4b0ff56602f95b))
 * bug fix  **docs:** stackblitz icon alignment ([#300](https://github.com/koobiq/angular-components/issues/300)) ([539f1b1](https://github.com/koobiq/angular-components/commit/539f1b1c91aeedc35e266211bc7b63e375118970))
 * bug fix  **docs:** updated kbd styles in table (#DS-2495) ([#303](https://github.com/koobiq/angular-components/issues/303)) ([71825f6](https://github.com/koobiq/angular-components/commit/71825f6a2054b8de4f811095cc506d39be022590))
 * bug fix  **navbar:** added tokens to vertical navbar ([#304](https://github.com/koobiq/angular-components/issues/304)) ([3adb052](https://github.com/koobiq/angular-components/commit/3adb052a1a9df6d8c9d1cf1848934dbcae12986e))

## 17.7.1 (2024-09-20)

### Koobiq

 * bug fix  **docs:** added required module import ([#299](https://github.com/koobiq/angular-components/issues/299)) ([0300980](https://github.com/koobiq/angular-components/commit/030098082acbcd5b9d89ea05fd3bc73c49d7a31d))

# 17.7.0 (2024-09-20)

### Koobiq

 * bug fix  **docs:** docs examples buttons margins incapsulated (#DS-2887) ([#290](https://github.com/koobiq/angular-components/issues/290)) ([58ae7cb](https://github.com/koobiq/angular-components/commit/58ae7cba43f6744f2982270d72471989c411b45d))
 * bug fix  **select:** throws error when closed in sidepanel (#DS-2893) ([#297](https://github.com/koobiq/angular-components/issues/297)) ([b0f982c](https://github.com/koobiq/angular-components/commit/b0f982cb7d6d3d1acdad26e0c7a475255211ba44))
 * feature  migrated on new angular control flow (#DS-2872) ([#284](https://github.com/koobiq/angular-components/issues/284)) ([d8e3b90](https://github.com/koobiq/angular-components/commit/d8e3b909d614e046cd2e2c37d723109034348223))
 * feature  **visual:** components theming with CSS-vars (#DS-2829) ([#286](https://github.com/koobiq/angular-components/issues/286)) ([7be2560](https://github.com/koobiq/angular-components/commit/7be25606e167a360521bab4120c1d2de4bebdf90))
 * feature  **visual:** components theming with CSS-vars (#DS-2833) ([#295](https://github.com/koobiq/angular-components/issues/295)) ([b4e92b4](https://github.com/koobiq/angular-components/commit/b4e92b4a4b51832907c94640977b79b3336a6cd3))
 * feature  **visual:** components theming with CSS-vars (#DS-2845)  ([#287](https://github.com/koobiq/angular-components/issues/287)) ([960eafe](https://github.com/koobiq/angular-components/commit/960eafe58f2dcd272d845e02550298e9da57c04a))

## 17.6.1 (2024-09-17)

### Koobiq

 * bug fix  disabled state for borders (#DS-2874) ([#292](https://github.com/koobiq/angular-components/issues/292)) ([b894f31](https://github.com/koobiq/angular-components/commit/b894f31e1d69da65fa9ef731dd7f087c9607225e))

# 17.6.0 (2024-09-17)

### Koobiq

 * bug fix  **form-field:** kbq-password-hint error (#DS-2868) ([#277](https://github.com/koobiq/angular-components/issues/277)) ([1fdbf29](https://github.com/koobiq/angular-components/commit/1fdbf290aaa0751ca89d56812f2846de376e4150))
 * bug fix  **markdown:** fixed markdown tokens initialization ([#291](https://github.com/koobiq/angular-components/issues/291)) ([3528e93](https://github.com/koobiq/angular-components/commit/3528e933e389770538036dc0f640019202ab10e6))
 * feature  **code-block:** components theming with CSS-vars (#DS-2806)  ([#271](https://github.com/koobiq/angular-components/issues/271)) ([20d57d6](https://github.com/koobiq/angular-components/commit/20d57d6772f1ce78192cdfc53c3944c70e70499f))
 * feature  **description-list:** components theming with CSS-vars (#DS-2846)  ([#274](https://github.com/koobiq/angular-components/issues/274)) ([fd0db45](https://github.com/koobiq/angular-components/commit/fd0db45792dc14861476fc5e06fe90ee90766695))
 * feature  **divider:** components theming with CSS-vars (#DS-2809) ([#270](https://github.com/koobiq/angular-components/issues/270)) ([fe09b49](https://github.com/koobiq/angular-components/commit/fe09b4927051d7cdac43160531315247ca1b1acc))
 * feature  **docs:** theme switch refactoring (#DS-2796) ([#266](https://github.com/koobiq/angular-components/issues/266)) ([1f5e0ae](https://github.com/koobiq/angular-components/commit/1f5e0ae4f20d3b690c7928547fac3c86a510d89e))
 * feature  **empty-state:** components theming with CSS-vars (#DS-2811)  ([#272](https://github.com/koobiq/angular-components/issues/272)) ([54d48e4](https://github.com/koobiq/angular-components/commit/54d48e45c5d367f2178cf1d3fd0ef3aa373d912c))
 * feature  **file-upload:** components theming with CSS-vars (#DS-2812)  ([#273](https://github.com/koobiq/angular-components/issues/273)) ([e26cdaf](https://github.com/koobiq/angular-components/commit/e26cdaf645d7c51ca5cd72896ef459bfa9e1a00e))
 * feature  **table:** components theming with CSS-vars (#DS-2843)  ([#275](https://github.com/koobiq/angular-components/issues/275)) ([df9afc7](https://github.com/koobiq/angular-components/commit/df9afc7a29698db531c2a50f82e027c3b17efa42))
 * feature  **textarea:** components theming with CSS-vars (#DS-2835)  ([#283](https://github.com/koobiq/angular-components/issues/283)) ([e73b9a5](https://github.com/koobiq/angular-components/commit/e73b9a5b40c44ac4b803af60f25a1a34dd97700f))
 * feature  **timezone:** components theming with CSS-vars (#DS-2836)  ([#282](https://github.com/koobiq/angular-components/issues/282)) ([6b6d370](https://github.com/koobiq/angular-components/commit/6b6d370e97cb55191ca414c5064bd154d65fba5d))
 * feature  **toast:** components theming with CSS-vars (#DS-2837)  ([#281](https://github.com/koobiq/angular-components/issues/281)) ([234a5c3](https://github.com/koobiq/angular-components/commit/234a5c3e11373fd7069221096f031db40c41808c))
 * feature  **toggle:** components theming with CSS-vars (#DS-2839)  ([#280](https://github.com/koobiq/angular-components/issues/280)) ([5977376](https://github.com/koobiq/angular-components/commit/5977376c162e121a1be7074edf9d2a110cf9a19f))
 * feature  **tooltip:** components theming with CSS-vars (#DS-2840)  ([#279](https://github.com/koobiq/angular-components/issues/279)) ([bd9187e](https://github.com/koobiq/angular-components/commit/bd9187e0d53012028e8b5afb092cc4f25d2353d6))
 * feature  **tree-select:** components theming with CSS-vars (#DS-2841)  ([#278](https://github.com/koobiq/angular-components/issues/278)) ([290b077](https://github.com/koobiq/angular-components/commit/290b077328a006fb8a233f1c1a39fa6279edffc0))
 * feature  **tree:** components theming with CSS-vars (#DS-2842)  ([#276](https://github.com/koobiq/angular-components/issues/276)) ([7d34f44](https://github.com/koobiq/angular-components/commit/7d34f4444a15e0ce9120838ac218f9787becb7b0))
 * feature  **visual:** components theming with CSS-vars (#DS-2823) ([#285](https://github.com/koobiq/angular-components/issues/285)) ([be19c9e](https://github.com/koobiq/angular-components/commit/be19c9e24ff8ad29ba77c47672cba88cce5d44c7))

# 17.5.0 (2024-09-11)

### Koobiq

 * bug fix  api-gen build warnings ([#253](https://github.com/koobiq/angular-components/issues/253)) ([791114a](https://github.com/koobiq/angular-components/commit/791114a957d7e089cdcad1b84fb3124a6375c2da))
 * bug fix  **button-toggle:** focus styling (#DS-2776) ([#263](https://github.com/koobiq/angular-components/issues/263)) ([a5ce429](https://github.com/koobiq/angular-components/commit/a5ce42984ae3ba53afd1ce647dd2fe00c8cba05a))
 * bug fix  **markdowm:** headings margins (#DS-2848) ([#259](https://github.com/koobiq/angular-components/issues/259)) ([dced216](https://github.com/koobiq/angular-components/commit/dced2167cf2804990d36997f399bb86a4dbcb6d8))
 * bug fix  **modal:** afterClose return type (#DS-2793) ([#257](https://github.com/koobiq/angular-components/issues/257)) ([91100a5](https://github.com/koobiq/angular-components/commit/91100a54d77a6ee0dbb7d7774e08d74196fc97c0))
 * feature  added components-experimental section ([#258](https://github.com/koobiq/angular-components/issues/258)) ([ef902f0](https://github.com/koobiq/angular-components/commit/ef902f0d55e3c5d4748618d41e30272fe3806fb1))
 * feature  added default type value for modal return value ([#254](https://github.com/koobiq/angular-components/issues/254)) ([c87daed](https://github.com/koobiq/angular-components/commit/c87daed84ff0fe74f5170ba549e58e60a401375a))
 * feature  **alert,visual:** theming with CSS variables (#DS-2679)  ([#208](https://github.com/koobiq/angular-components/issues/208)) ([fe332ad](https://github.com/koobiq/angular-components/commit/fe332ad6092bdfd14946be25f3c9ea12123a11fc))
 * feature  **checkbox,button-toggle,button,badge,autocomplete:** components theming with CSS-vars (#DS-2805) ([#262](https://github.com/koobiq/angular-components/issues/262)) ([223d195](https://github.com/koobiq/angular-components/commit/223d195d00de47570bfd50ae88af3cdbcb5fb655))
 * feature  **docs,chore:** added theme-less tokens,updated lines/contrast-fade (#DS-2803) ([#261](https://github.com/koobiq/angular-components/issues/261)) ([3db5611](https://github.com/koobiq/angular-components/commit/3db5611a65fb3210f69a88de140e5c8f48ffcf23))
 * feature  **modal:** added KBQ_MODAL_DATA (#DS-2715) ([#264](https://github.com/koobiq/angular-components/issues/264)) ([1128223](https://github.com/koobiq/angular-components/commit/11282236a1bfaf4c71c5d529936e1ea602922ad6))
 * feature  **pop-up:** refactoring KbqPopUpTrigger, KbqPopUp (#DS-2852) ([#260](https://github.com/koobiq/angular-components/issues/260)) ([b50ba3c](https://github.com/koobiq/angular-components/commit/b50ba3c4712851280748bb34ae0d487dd3e46a9b))
 * feature  updated package scripts ([#249](https://github.com/koobiq/angular-components/issues/249)) ([45e1f91](https://github.com/koobiq/angular-components/commit/45e1f91aa5c2b6002e5f4adf9f74d1d24d2ec6f0))
 * feature  **visual:** components theming with CSS-vars (#DS-2817 ([#267](https://github.com/koobiq/angular-components/issues/267)) ([34dc444](https://github.com/koobiq/angular-components/commit/34dc4448c40b3e12290aa5c67ad4e4f43430d578))

# 17.4.0 (2024-09-04)

### Koobiq

 * bug fix  **modal:** return type (#DS-2702) ([#243](https://github.com/koobiq/angular-components/issues/243)) ([07a356a](https://github.com/koobiq/angular-components/commit/07a356a84e16569eb4b8f3b0940f9bc7dd30fa0c))
 * bug fix  **number:** input number stepper arrow fix (#DS-2790) ([#246](https://github.com/koobiq/angular-components/issues/246)) ([d3100f4](https://github.com/koobiq/angular-components/commit/d3100f4fd061f574f285d0ea0f8190b7b5ca1d38))
 * bug fix  **popover:** close button background dark-theme ([#251](https://github.com/koobiq/angular-components/issues/251)) ([fb3b3da](https://github.com/koobiq/angular-components/commit/fb3b3da22a4e3664bdcb9d917f1b0d2f76f31afa))
 * bug fix  resolved stackblitz warnings (#DS-2785) ([#239](https://github.com/koobiq/angular-components/issues/239)) ([ff0352b](https://github.com/koobiq/angular-components/commit/ff0352b3bd6c9d31db94a09badb7301645979691))
 * feature  added stylelint rule - selector-no-union-class-name (#DS-2783) ([#236](https://github.com/koobiq/angular-components/issues/236)) ([0188817](https://github.com/koobiq/angular-components/commit/0188817951e60d889b38d9fd7b990c938b2801c5))
 * feature  **docs:** examples for datepicker (#DS-2744) ([#232](https://github.com/koobiq/angular-components/issues/232)) ([00537a7](https://github.com/koobiq/angular-components/commit/00537a74a05d0a5babd1cd09bb63a1085d797740))
 * feature  **docs:** popover new docs (#DS-2731) ([#215](https://github.com/koobiq/angular-components/issues/215)) ([4270d36](https://github.com/koobiq/angular-components/commit/4270d3689864d01c635abe6b0e430210d860f66f))
 * feature  **docs:** updated tsconfig paths ([#247](https://github.com/koobiq/angular-components/issues/247)) ([9f34855](https://github.com/koobiq/angular-components/commit/9f34855ebf28960b977896be509e277356fa9905))
 * feature  **markdown:** markdown fixes styles + markdown new docs (#DS-2629)  ([#187](https://github.com/koobiq/angular-components/issues/187)) ([c66034a](https://github.com/koobiq/angular-components/commit/c66034a04c56cb272d10ad5eeb436abb157f947d))
 * feature  **popover:** add closable (#DS-2754) ([#214](https://github.com/koobiq/angular-components/issues/214)) ([9bb36af](https://github.com/koobiq/angular-components/commit/9bb36af79cbb8243c89d4b2b328dc7bf334886fe))
 * feature  **popover:** content shadows if scroll (#DS-2753) ([#237](https://github.com/koobiq/angular-components/issues/237)) ([1778e51](https://github.com/koobiq/angular-components/commit/1778e5187a530d27c19d66540dbf2881e2ad6259))
 * feature  refactored tools/api-gen module (#DS-2766) ([#241](https://github.com/koobiq/angular-components/issues/241)) ([aefc57b](https://github.com/koobiq/angular-components/commit/aefc57bfc6b211811bf0ebe1b5d12af3ec94fc65))
 * feature  removed unused file for public_api_guard ([#248](https://github.com/koobiq/angular-components/issues/248)) ([ed83b97](https://github.com/koobiq/angular-components/commit/ed83b9750104e2ac5e1f1e629097c1754d5d9dfb))
 * feature  renamed stackblitz demo module (#DS-2782) ([#234](https://github.com/koobiq/angular-components/issues/234)) ([72b13af](https://github.com/koobiq/angular-components/commit/72b13af8d4fac53ed3085e2eedab561a27322347))
 * feature  **visual, navbar:** applied new tokens for components, updated navbar styles (#DS-2786) ([#244](https://github.com/koobiq/angular-components/issues/244)) ([87beeb8](https://github.com/koobiq/angular-components/commit/87beeb88c2929007797e98b8c2d717c9844c8526))

# 17.3.0 (2024-08-26)

### Koobiq

 * bug fix  **docs,chore:** docs api gen within CI ([#227](https://github.com/koobiq/angular-components/issues/227)) ([36e9cb1](https://github.com/koobiq/angular-components/commit/36e9cb1432ac4f8cb0432c7919a19c8fa7677493))
 * bug fix  revert pnpm migration ([#222](https://github.com/koobiq/angular-components/issues/222)) ([37fb6d1](https://github.com/koobiq/angular-components/commit/37fb6d121e97807067e323a92b2de92532659fa0))
 * bug fix  **tabs:** prevent closing popover on scroll in tab (#DS-2749) ([#224](https://github.com/koobiq/angular-components/issues/224)) ([baef7c9](https://github.com/koobiq/angular-components/commit/baef7c95a745b7175a010ae60e2d7b12aed4bf7e))
 * bug fix  **typography:** initialize base typography with use of css-vars (#DS-2757) ([#229](https://github.com/koobiq/angular-components/issues/229)) ([f84045b](https://github.com/koobiq/angular-components/commit/f84045b1a8e0ee93b2e7bb3f2b397054086e7a90))
 * bug fix  **visual:** corrected kbq-css vars typos & added kbq-css-vars for properties with map.get only (#DS-2756) ([#225](https://github.com/koobiq/angular-components/issues/225)) ([7421ab7](https://github.com/koobiq/angular-components/commit/7421ab76ce4fe36c23ba04eb23c9d6023ecfbb6e))
 * feature  **docs:** added support root tsconfig (#DS-2775) ([#231](https://github.com/koobiq/angular-components/issues/231)) ([d179528](https://github.com/koobiq/angular-components/commit/d179528b01c86fb2a2ee17c6f3fb496dff23ce59))
 * feature  migrated apps/docs from karma+jasmine to jest (#DS-2765) ([#226](https://github.com/koobiq/angular-components/issues/226)) ([cbff3e3](https://github.com/koobiq/angular-components/commit/cbff3e3d774295d6d3ca6e43a0b5b8f4888c56f2))
 * feature  migrated packages/components from jasmine/karma to jest (#DS-2694) ([#196](https://github.com/koobiq/angular-components/issues/196)) ([8b218e9](https://github.com/koobiq/angular-components/commit/8b218e95754d60618f62f75cdc51ef4c7de086f2))

# 17.2.0 (2024-08-20)

### Koobiq

 * bug fix  **docs:** added @docsearch/css dependency ([#212](https://github.com/koobiq/angular-components/issues/212)) ([d99030b](https://github.com/koobiq/angular-components/commit/d99030b58016808b7277654bbe1f187812d3ae65))
 * bug fix  hide tooltip and popover on disable (#DS-2733) ([#218](https://github.com/koobiq/angular-components/issues/218)) ([75234dd](https://github.com/koobiq/angular-components/commit/75234ddeddd3212b0fa7132f1ec4ca5cbe7ab253))
 * bug fix  **toast:** close icon top by calc variables (#DS-2738) ([#207](https://github.com/koobiq/angular-components/issues/207)) ([7d0bd50](https://github.com/koobiq/angular-components/commit/7d0bd503e3c198565c1251af8b4df7e598248dc6))
 * feature  migrated from yarn to pnpm (#DS-2687) ([#209](https://github.com/koobiq/angular-components/issues/209)) ([6d62e7b](https://github.com/koobiq/angular-components/commit/6d62e7b6115b642ed981feafc391a78ed0226af8))
 * feature  removed card component (#DS-2534) ([#203](https://github.com/koobiq/angular-components/issues/203)) ([5df8982](https://github.com/koobiq/angular-components/commit/5df898260597ab229b0219a17ad9a04d424aa1b0))
 * feature  **tooltip:** arrowless & error, warning colors (#DS-2645) ([#210](https://github.com/koobiq/angular-components/issues/210)) ([6ae1371](https://github.com/koobiq/angular-components/commit/6ae137109d942f77b6fca7f62f91719027f24387))
 * feature  updated design-tokens 3.3.1 ([#219](https://github.com/koobiq/angular-components/issues/219)) ([29d11c7](https://github.com/koobiq/angular-components/commit/29d11c74bff6f8d5d02b46c3cfb91b3626082517))

# 17.1.0 (2024-08-13)

### Koobiq

 * bug fix  **datepicker:** use min/max in calendar in input (#DS-2610) ([#204](https://github.com/koobiq/angular-components/issues/204)) ([3dbf830](https://github.com/koobiq/angular-components/commit/3dbf8306b568de2c7645fc9809f19785124556b4))
 * bug fix  **toast:** added kbq-title for toasts (#DS-2726) ([#197](https://github.com/koobiq/angular-components/issues/197)) ([31ffc94](https://github.com/koobiq/angular-components/commit/31ffc949c72e700f32eceed13089cdec1e08bd10))
 * bug fix  **toggle:** disabled label fix (#DS-2742) ([#206](https://github.com/koobiq/angular-components/issues/206)) ([75bf533](https://github.com/koobiq/angular-components/commit/75bf5331391b569da0f23784aa4bed4a6e69a759))
 * feature  **navbar:** added option [openOver] for kbq-vertical-navbar (#DS-2714) ([#198](https://github.com/koobiq/angular-components/issues/198)) ([214a9ad](https://github.com/koobiq/angular-components/commit/214a9ad6082c3bb08569ef687803cfa6e39ffbde))
 * feature  **styles:** add new variables mixins (#DS-2727) ([#200](https://github.com/koobiq/angular-components/issues/200)) ([ef84ffa](https://github.com/koobiq/angular-components/commit/ef84ffaa1299b5ac703d42a394f3d46416d615ae))

## 17.0.3 (2024-08-08)

### Koobiq

 * bug fix  **docs:** docsearch always finds nothing ([#199](https://github.com/koobiq/angular-components/issues/199)) ([7afd0ed](https://github.com/koobiq/angular-components/commit/7afd0ed7bc8b62565dd7fee35a25d961ee707250))
 * bug fix  **docs:** fixed calendar doubleclicks (#DS-2728) ([#195](https://github.com/koobiq/angular-components/issues/195)) ([96afcc6](https://github.com/koobiq/angular-components/commit/96afcc6344437fee44c0528464e3c86a6e2e4ffb))
 * feature  added restore version.ts in pre-commit hook ([#202](https://github.com/koobiq/angular-components/issues/202)) ([905f7d1](https://github.com/koobiq/angular-components/commit/905f7d10054052a5100120e4bcfec305d36a86a6))
 * feature  **code-block:** show actionbar on hover/focus (#DS-2335) ([#184](https://github.com/koobiq/angular-components/issues/184)) ([529e681](https://github.com/koobiq/angular-components/commit/529e681b50f34833360e4e29de119df528a18f95))

## 17.0.2 (2024-08-06)

### Koobiq

 * bug fix  **datepicker:** short month name select (#DS-2684) ([#190](https://github.com/koobiq/angular-components/issues/190)) ([a55922c](https://github.com/koobiq/angular-components/commit/a55922c6e316f82e1807290ff79518715218192b))
 * bug fix  **docs:** fixed last example in list (#DS-2711) ([#186](https://github.com/koobiq/angular-components/issues/186)) ([7288755](https://github.com/koobiq/angular-components/commit/72887557de60f0e4aa00e6b37e1f4e9c1772bc39))
 * bug fix  **docs:** fixed stackblitz button name (#DS-2720) ([#191](https://github.com/koobiq/angular-components/issues/191)) ([84025b2](https://github.com/koobiq/angular-components/commit/84025b2e59d94c6440ec309052c31984be93376a))
 * bug fix  **toast:** fixed long names in toasts (#DS-2707) ([#188](https://github.com/koobiq/angular-components/issues/188)) ([a83a0fb](https://github.com/koobiq/angular-components/commit/a83a0fb42716a42df36c0460b06b9eb5873b6179))
 * bug fix  **toggle:** toggles vertical fix (#DS-2713) ([#189](https://github.com/koobiq/angular-components/issues/189)) ([5811b8d](https://github.com/koobiq/angular-components/commit/5811b8d90ac6317673da5688d0551b3becc344db))
 * feature  update design tokens to 3.0.0 ([#193](https://github.com/koobiq/angular-components/issues/193)) ([29b59a9](https://github.com/koobiq/angular-components/commit/29b59a9f7c28d220acd5928c4fc7f5583384a08f))

## 17.0.1 (2024-08-02)

### Koobiq

 * feature  **docs:** output code from md as code-block (#DS-2553) ([#177](https://github.com/koobiq/angular-components/issues/177)) ([6277fbf](https://github.com/koobiq/angular-components/commit/6277fbf8b8dbb66441626655fe4071ddfde7b339))

# 17.0.0 (2024-07-31)

### Koobiq

 * bug fix  **button:** added focus outline (#DS-2708) ([#183](https://github.com/koobiq/angular-components/issues/183)) ([a50ea70](https://github.com/koobiq/angular-components/commit/a50ea702cee5a86d88119a08ceca6489ca2783c8))
 * bug fix  **docs:** alert - article and examples (#DS-2584) ([#103](https://github.com/koobiq/angular-components/issues/103)) ([6004396](https://github.com/koobiq/angular-components/commit/60043969aa61713f83d60dad79c09c91b4639a28))
 * bug fix  **file-upload:** fixed long files names (#DS-2641) ([#147](https://github.com/koobiq/angular-components/issues/147)) ([658e7e9](https://github.com/koobiq/angular-components/commit/658e7e9234bf9b320ca867ef6c9cfd0f5367e8b3))
 * bug fix  **list:** fixed option icon size by list line-height variables (#DS-2710) ([#185](https://github.com/koobiq/angular-components/issues/185)) ([e74bf3f](https://github.com/koobiq/angular-components/commit/e74bf3f120a7fd1bc77dd9b6836e191f303e3e18))
 * bug fix  **modal:** fixed scroll if childs contains radio or toggle (#DS-2701) ([#182](https://github.com/koobiq/angular-components/issues/182)) ([0f964fd](https://github.com/koobiq/angular-components/commit/0f964fd24ba2f81eebadcb488e89f6621164896a))
 * bug fix  **select,tree-select:** item width calculation (#DS-2649) ([#175](https://github.com/koobiq/angular-components/issues/175)) ([a3cf1cc](https://github.com/koobiq/angular-components/commit/a3cf1cca2b0fc403698af3da6eb9e5622ad9fce6))
 * bug fix  **tabs:** Incorrect text placement in kbq-tab-link (#DS-2675) ([#176](https://github.com/koobiq/angular-components/issues/176)) ([8a154b5](https://github.com/koobiq/angular-components/commit/8a154b56a18cac9b038426b6fc1c4d96bffab52c))
 * bug fix  **tabs:** labels icons fix (#DS-2698) ([#169](https://github.com/koobiq/angular-components/issues/169)) ([0b98162](https://github.com/koobiq/angular-components/commit/0b98162aa1d42f6351ee7333237f0b54fb5003c5))
 * feature  added eslint support, removed tslint (#DS-2654) ([#168](https://github.com/koobiq/angular-components/issues/168)) ([f357e5c](https://github.com/koobiq/angular-components/commit/f357e5c7a58efdc820dadfc7d87f55f47e8336f1))
 * feature  **buttons:** new tokens borders and focused outlines (#DS-2662) ([#174](https://github.com/koobiq/angular-components/issues/174)) ([25582e2](https://github.com/koobiq/angular-components/commit/25582e2b197363102665345130116d62587e9eb7))
 * feature  updated design-tokens to rc15 ([#172](https://github.com/koobiq/angular-components/issues/172)) ([3a3ddf8](https://github.com/koobiq/angular-components/commit/3a3ddf823e66d9d8ff97ba2a73b68d47a69e8d1e))
 * feature  updated husky and lint-staged ([#180](https://github.com/koobiq/angular-components/issues/180)) ([fe356c6](https://github.com/koobiq/angular-components/commit/fe356c6c455d2aa7ca44f09e2c1efd708dea13ce))

# 17.0.0-rc.12 (2024-07-25)

### Koobiq

 * bug fix  **button:** fixed progress animation (speed, line, colors) ([#165](https://github.com/koobiq/angular-components/issues/165)) ([0b92651](https://github.com/koobiq/angular-components/commit/0b92651ed1f98ea5fdd6feae170002fd747b869d))
 * bug fix  **docs:** default font (#DS-2648) ([#151](https://github.com/koobiq/angular-components/issues/151)) ([33eb788](https://github.com/koobiq/angular-components/commit/33eb7881ef9adb90ffaf980efb460f60a49dcc81))
 * bug fix  **link:** icons vertical position fixed in links (#DS-2697) ([#167](https://github.com/koobiq/angular-components/issues/167)) ([f178916](https://github.com/koobiq/angular-components/commit/f178916ddd009387d79af8f0767d26cdb08b19e3))
 * bug fix  **toast:** new toast icon padding (#DS-2657) ([#161](https://github.com/koobiq/angular-components/issues/161)) ([64e17fa](https://github.com/koobiq/angular-components/commit/64e17fa62f3263296e705a9d8a74c4fd3f088e69))
 * bug fix  **typography:** font-style italic fix (#DS-2671) ([#153](https://github.com/koobiq/angular-components/issues/153)) ([bfa0189](https://github.com/koobiq/angular-components/commit/bfa0189695d5587ef12b1ac4a1fae2bbe094f334))
 * feature  **docs:** added icon-items (#DS-2636) ([#155](https://github.com/koobiq/angular-components/issues/155)) ([31faf22](https://github.com/koobiq/angular-components/commit/31faf22fe7ebe88797e69d0a017a42010d9bd435))
 * feature  migrated from jasmine/karma to jest (#DS-2192) ([#154](https://github.com/koobiq/angular-components/issues/154)) ([2834488](https://github.com/koobiq/angular-components/commit/2834488c37baea6a2d7caa1dbe9bf584237f5e1c))

# 17.0.0-rc.11 (2024-07-23)

### Koobiq

 * bug fix  **datepicker, timepicker:** lost focus after backspace/delete (#DS-2492) ([#145](https://github.com/koobiq/angular-components/issues/145)) ([39c5476](https://github.com/koobiq/angular-components/commit/39c547689a1319712bc85405f8d0fac8c099edeb))
 * bug fix  **docs:** example start command change (#DS-2529) ([#142](https://github.com/koobiq/angular-components/issues/142)) ([e88b5e7](https://github.com/koobiq/angular-components/commit/e88b5e7ad74f59d534d80e3ddd66e3d48a37a395))
 * bug fix  **docs:** examples, api sections selection and scroll after link opened (#DS-2478) ([#148](https://github.com/koobiq/angular-components/issues/148)) ([efe9e29](https://github.com/koobiq/angular-components/commit/efe9e29caa63e3f6683c40129cacd1111d8f8602))
 * bug fix  **docs:** update tokens for disabled radio (#DS-2635)  ([#146](https://github.com/koobiq/angular-components/issues/146)) ([a9d24a9](https://github.com/koobiq/angular-components/commit/a9d24a9421124cc62aea27b19e60b9f0ff5f62a0))
 * bug fix  **dropdown:** focused keyboard dropdown items fix (#DS-2665) ([#158](https://github.com/koobiq/angular-components/issues/158)) ([c25d41d](https://github.com/koobiq/angular-components/commit/c25d41dda3788ef536066739df8645d68157f111))
 * bug fix  **link:** alignment of the icon relative to the text (#DS-2690) ([#163](https://github.com/koobiq/angular-components/issues/163)) ([78a3527](https://github.com/koobiq/angular-components/commit/78a3527cfdc02cd6bf807abc56759ef13a969294))
 * bug fix  **list:** replaced all size/padding tokens with css variables and fi… ([#132](https://github.com/koobiq/angular-components/issues/132)) ([f00229c](https://github.com/koobiq/angular-components/commit/f00229ce0fa06971a790267d9aba0e86f5e1ab46))
 * bug fix  **modal:** text in modal title is not cut off (#DS-2430) ([#149](https://github.com/koobiq/angular-components/issues/149)) ([c798080](https://github.com/koobiq/angular-components/commit/c798080b7ed10238736e140e35ae9402356c4665))
 * bug fix  **navbar:** fixed navbar dropdown (#DS-2558) ([#131](https://github.com/koobiq/angular-components/issues/131)) ([8001b6d](https://github.com/koobiq/angular-components/commit/8001b6de91c08d577ce0b86587349d57135540da))
 * bug fix  **radio:** fixed disabled radio styles (#DS-2666) ([#143](https://github.com/koobiq/angular-components/issues/143)) ([d0836d8](https://github.com/koobiq/angular-components/commit/d0836d87ebdc17b88a5987e1e145593ab452cc72))
 * bug fix  **radio:** radio icon top positions fixed (#DS-2691) ([#162](https://github.com/koobiq/angular-components/issues/162)) ([b8aa831](https://github.com/koobiq/angular-components/commit/b8aa83159e9811a4e649954e2592a4b2b60480bb))
 * bug fix  **sidepanel:** fixed sidepanel max width (#DS-2314)  ([#141](https://github.com/koobiq/angular-components/issues/141)) ([7f55e8f](https://github.com/koobiq/angular-components/commit/7f55e8facffcff3d8a2b79198ceab3cdc427022d))
 * bug fix  **tree-select:** localization for hiddenItemsText (#DS-2680) ([#157](https://github.com/koobiq/angular-components/issues/157)) ([fcb79cb](https://github.com/koobiq/angular-components/commit/fcb79cb4aedaf9137947ac4c032048ab20085276))
 * feature  added prettier support for html, xml files (#DS-2653) ([#152](https://github.com/koobiq/angular-components/issues/152)) ([600099a](https://github.com/koobiq/angular-components/commit/600099a5368a7a6529536f3caf8717fc446106c0))
 * feature  added prettier support for json, js, ts files (#DS-2569) ([#136](https://github.com/koobiq/angular-components/issues/136)) ([df94377](https://github.com/koobiq/angular-components/commit/df943777b61ffe6c1084701f65dcc7a3356e2f78))
 * feature  **docs:** updated example code block show (#DS-2602) ([#150](https://github.com/koobiq/angular-components/issues/150)) ([ab70e78](https://github.com/koobiq/angular-components/commit/ab70e78f9aed73ffeabd93874fa0bf769ac21fb6))
 * feature  **docs:** welcome page - new images for empty state (#DS-2668) ([#156](https://github.com/koobiq/angular-components/issues/156)) ([8d003bf](https://github.com/koobiq/angular-components/commit/8d003bf7abf3091fbadfd021877fc0bbbfbf2657))
 * feature  **timepicker:** placeholder and view value localization (#DS-2059) ([#144](https://github.com/koobiq/angular-components/issues/144)) ([c094f61](https://github.com/koobiq/angular-components/commit/c094f61bb1476a4ac879ba9a46bb6d703ad598b5))

# 17.0.0-rc.10 (2024-07-17)

### Koobiq

 * bug fix  **badge:** outline badges borders color (#DS-3640)  ([#139](https://github.com/koobiq/angular-components/issues/139)) ([dbe5a60](https://github.com/koobiq/angular-components/commit/dbe5a606c7e5be2749245bad372c793dba182bf2))
 * bug fix  **button:** background for filled-contrast-fade-[off/on]-states-disabled-background ([53fd6e6](https://github.com/koobiq/angular-components/commit/53fd6e635a558625f7908422b74a344082842f28))
 * bug fix  **docs,toast:** single stack of toasts (#DS-2541) ([#140](https://github.com/koobiq/angular-components/issues/140)) ([7bcd539](https://github.com/koobiq/angular-components/commit/7bcd53908c09439add656e0744351c7aa91cad9e))
 * bug fix  **docs:** fixed Algolia crawler ([1a9d5d4](https://github.com/koobiq/angular-components/commit/1a9d5d40387ffe3214e1ba953b34e449b6ce08bd))
 * bug fix  **docs:** highlight selected item (#DS-2597) ([#137](https://github.com/koobiq/angular-components/issues/137)) ([70a78a5](https://github.com/koobiq/angular-components/commit/70a78a546697800466e5acb06e9841acd995b8a8))
 * bug fix  **select:** "show more" text calculations (#DS-2649) ([#135](https://github.com/koobiq/angular-components/issues/135)) ([6d2d962](https://github.com/koobiq/angular-components/commit/6d2d962699a39f48f5c322b9a1c2df7ed7b3895d))
 * feature  added prettier support for markdown and yaml (#DS-2650) ([#133](https://github.com/koobiq/angular-components/issues/133)) ([ca5d770](https://github.com/koobiq/angular-components/commit/ca5d770eb27cbb0b028d74e252c9a45dac778ea4))
 * feature  added prettier support for stylelint (#DS-2568) ([#130](https://github.com/koobiq/angular-components/issues/130)) ([eb9ff28](https://github.com/koobiq/angular-components/commit/eb9ff28fac3a0ae7a33c8e3afb4b3b84f86c4415))
 * feature  **docs:** theming article rewrite (#DS-2544) ([#114](https://github.com/koobiq/angular-components/issues/114)) ([14756c3](https://github.com/koobiq/angular-components/commit/14756c34d80549a8a2220e198e67e0fbc7e5f719))
 * feature  **empty-state:** added empty-state (#DS-2572) ([#129](https://github.com/koobiq/angular-components/issues/129)) ([d0fe7d8](https://github.com/koobiq/angular-components/commit/d0fe7d84dcac86b0a1be4deb2f20935de31e58d0))

# 17.0.0-rc.9 (2024-07-10)

### Koobiq

 * bug fix  **checkbox:** added background to pseudo (#DS-2643) ([#126](https://github.com/koobiq/angular-components/issues/126)) ([1887d9d](https://github.com/koobiq/angular-components/commit/1887d9df0932b47e8948abfc7a27e3bac063dcc3))
 * feature  **docs:** moved sitemap.xml and robots.txt to root ([#127](https://github.com/koobiq/angular-components/issues/127)) ([846c4a4](https://github.com/koobiq/angular-components/commit/846c4a4032a2db7e90def27130fe1fa023e62b01))

# 17.0.0-rc.8 (2024-07-09)

### Koobiq

 * bug fix  box-shadow gpu lines ([#115](https://github.com/koobiq/angular-components/issues/115)) ([f98188c](https://github.com/koobiq/angular-components/commit/f98188c81325a40a044f40f2a38ca72ec32e515f))
 * bug fix  **cspell:** ru json cspell fixes ([#122](https://github.com/koobiq/angular-components/issues/122)) ([adfcfef](https://github.com/koobiq/angular-components/commit/adfcfef3465fc3b5e734a494e20c87e651818791))
 * bug fix  **dropdown:** missprint changeDetectorRef fix (#DS-2594) ([#117](https://github.com/koobiq/angular-components/issues/117)) ([f497045](https://github.com/koobiq/angular-components/commit/f497045261dcde04cbec60266d618fcea28980fa))
 * bug fix  missprint MM_CHANNGEL_NAME fix (#DS-2590) ([#119](https://github.com/koobiq/angular-components/issues/119)) ([3856385](https://github.com/koobiq/angular-components/commit/3856385f379dfc8820b9de4b37bf5fce87912e75))
 * bug fix  **navbar:** fixed vetical align icons + kbq-navbar-title styles (#DS-2595) ([#123](https://github.com/koobiq/angular-components/issues/123)) ([0312d13](https://github.com/koobiq/angular-components/commit/0312d137975a74b759731402725eb6f495a099fd))
 * bug fix  **popover:** fixed popovers buttons content (#DS-2527) ([#120](https://github.com/koobiq/angular-components/issues/120)) ([1af475e](https://github.com/koobiq/angular-components/commit/1af475efad71a6b47b6a5bbde71d53ec1f3b551f))
 * bug fix  **select:** move footer, trigger, matcher and search in common (#DS-2496) ([#116](https://github.com/koobiq/angular-components/issues/116)) ([c6b65ef](https://github.com/koobiq/angular-components/commit/c6b65efbe7b8de4e7df825af004e5bc501671c7f))
 * bug fix  **styles:** border-radius misstype fix (#DS-2591) ([#121](https://github.com/koobiq/angular-components/issues/121)) ([10af7cd](https://github.com/koobiq/angular-components/commit/10af7cda0e30c0bcf649b375c65d09ad39ae6538))
 * bug fix  **toast:** improved toastService timer performance (#DS-2521) ([#96](https://github.com/koobiq/angular-components/issues/96)) ([e5d6913](https://github.com/koobiq/angular-components/commit/e5d6913c1c0e32880136ff75ee79dbff94c0027c))
 * bug fix  **visual:** remove paddings in side-panel code-block (#DS-2293) ([#105](https://github.com/koobiq/angular-components/issues/105)) ([ea3b737](https://github.com/koobiq/angular-components/commit/ea3b73769a93c10f8ed9ce440edaf069d8b97f7b))
 * feature  **docs:** added algolia docsearch support (#DS-2503) ([#107](https://github.com/koobiq/angular-components/issues/107)) ([3da797e](https://github.com/koobiq/angular-components/commit/3da797e339ee0cdf8791fa41b7780f4314d6acfe))
 * feature  **docs:** auto hiding scrollbar in docs sidenav menu (#DS-2589) ([#118](https://github.com/koobiq/angular-components/issues/118)) ([c5af038](https://github.com/koobiq/angular-components/commit/c5af0382c4790318e0e4f9e2728b4d5adbb9f822))
 * feature  **docs:** New Sections for Radio Component (#DS-1483) ([#91](https://github.com/koobiq/angular-components/issues/91)) ([f0ae49e](https://github.com/koobiq/angular-components/commit/f0ae49e9b0e4edd5bfefe5c59fddae08c33a45f8))
 * feature  **tabs:** use tabId as selection key (#DS-1036) ([#109](https://github.com/koobiq/angular-components/issues/109)) ([4f648e0](https://github.com/koobiq/angular-components/commit/4f648e09fbc79ce2ea9c1b5b73cf1bb3a55cc8cd))
 * feature  **tag-input,autocomplete:** disable tag creation by the paste event (#DS-2455) ([#125](https://github.com/koobiq/angular-components/issues/125)) ([062c335](https://github.com/koobiq/angular-components/commit/062c33555752965307893ae6bf7d09aa780281e6))
 * feature  **visual:** update sizes for components (#DS-2168) ([#99](https://github.com/koobiq/angular-components/issues/99)) ([dc2f7ab](https://github.com/koobiq/angular-components/commit/dc2f7ab5e4741f6dbc434eb69ebe00f1e11363c9))

# 17.0.0-rc.7 "Inhouse Worksite" (2024-07-02)

### Koobiq

 * bug fix  **build:** peers placeholders (#DS-2621) ([#111](https://github.com/koobiq/angular-components/issues/111)) ([2a5478b](https://github.com/koobiq/angular-components/commit/2a5478b0f5d8049962412fef72829c5dde8916ef))
 * bug fix  **timepicker:** don't change model onBlur (#DS-2355) ([#110](https://github.com/koobiq/angular-components/issues/110)) ([3cd2f5f](https://github.com/koobiq/angular-components/commit/3cd2f5f7287ce9d3c9f3d7c14cf3b49394674cab))
 * bug fix  **visual:** kbq-title with inline blocks (#DS-2451) ([#97](https://github.com/koobiq/angular-components/issues/97)) ([a390fea](https://github.com/koobiq/angular-components/commit/a390fea31bccbee1cd435a492fcaf8cb248693a5))
 * bug fix  **visual:** welcome page images fixed (#DS-2583) ([#113](https://github.com/koobiq/angular-components/issues/113)) ([ee89638](https://github.com/koobiq/angular-components/commit/ee896389fdd54b23e96b598cc90d8a31eb2cb6c5))
 * feature  **docs:** new welcome page (#DS-2583) ([#102](https://github.com/koobiq/angular-components/issues/102)) ([4c35196](https://github.com/koobiq/angular-components/commit/4c351960d4af62c684bac52f2fe7a6ed697374aa))
 * feature  **icon-item:** Icon Item - big size, fade variant (#DS-2587) ([#108](https://github.com/koobiq/angular-components/issues/108)) ([a68d42a](https://github.com/koobiq/angular-components/commit/a68d42a6e66251bdfb9ab9f09c64ff7d28a9e32c))
 * feature  **styles:** css-variables (#DS-2338) ([#100](https://github.com/koobiq/angular-components/issues/100)) ([3334d72](https://github.com/koobiq/angular-components/commit/3334d72872f8e1b16c0b7e2a5f36cadb7b40a434))

# 17.0.0-rc.6 (2024-06-27)

### Koobiq

 * bug fix  **alert:** colors in dark theme (#DS-2555) ([#92](https://github.com/koobiq/angular-components/issues/92)) ([0018344](https://github.com/koobiq/angular-components/commit/001834400799190d5a0ded0b9304abe6edc7c247))
 * bug fix  **alert:** icon container alignment  (#DS-2519) ([#87](https://github.com/koobiq/angular-components/issues/87)) ([bd0de72](https://github.com/koobiq/angular-components/commit/bd0de7259983b089539fa3514b27429b96043422))
 * bug fix  **code-block:** "show all" position when expanded (#DS-2518) ([#85](https://github.com/koobiq/angular-components/issues/85)) ([db453f0](https://github.com/koobiq/angular-components/commit/db453f0d6a3fe7666577f3695054dd343aaf1dd0))
 * bug fix  **dropdown,list:** caption layout & heading, subheading fonts/colors (#DS-2461) ([#75](https://github.com/koobiq/angular-components/issues/75)) ([6e1904b](https://github.com/koobiq/angular-components/commit/6e1904be256e6bf4ffb134e88475880cf9ca92a7))
 * bug fix  **validation:** alert styles (#DS-2540) ([#83](https://github.com/koobiq/angular-components/issues/83)) ([173938d](https://github.com/koobiq/angular-components/commit/173938d9ce22023798c43a8876c1d24378228f76))
 * feature  **chore:** added cspell support for markdown files (#DS-2570) ([#94](https://github.com/koobiq/angular-components/issues/94)) ([d9c15b5](https://github.com/koobiq/angular-components/commit/d9c15b5c5183eff6fb5768ddb7b316473ec62f3f))
 * revert  Revert "refactor(docs): renamed sections (#DS-2535) (#88)" ([80d4969](https://github.com/koobiq/angular-components/commit/80d4969c074adff8c699f1f972b0c3324bc0ff5d))

# 17.0.0-rc.5 "Useful Form" (2024-06-14)

### Koobiq

 * bug fix  **docs,chore:** marked update (#DS-2536) ([#82](https://github.com/koobiq/angular-components/issues/82)) ([ea22b29](https://github.com/koobiq/angular-components/commit/ea22b29d597f76d4c2e0d242623cb2823f856ca8))
 * bug fix  **docs,chore:** ts -> mts (#DS-2401) ([#80](https://github.com/koobiq/angular-components/issues/80)) ([cc44707](https://github.com/koobiq/angular-components/commit/cc447073b8f726491eb426e715162e9446786459))
 * bug fix  **icon-item:** added warning color, fixed tokens after removal in design-tokens repo (#DS-2510) ([#54](https://github.com/koobiq/angular-components/issues/54)) ([dd6199f](https://github.com/koobiq/angular-components/commit/dd6199fd3fe6c15224d50385bfef69ebc6c76cca))
 * bug fix  **icon:** warning style (DS-2485) ([#77](https://github.com/koobiq/angular-components/issues/77)) ([87cd7ff](https://github.com/koobiq/angular-components/commit/87cd7ffdc09819ab2744a5b0510f213c499b227d))
 * bug fix  **select:** prevent closing under modal (#DS-2488) ([#76](https://github.com/koobiq/angular-components/issues/76)) ([e864f60](https://github.com/koobiq/angular-components/commit/e864f60fecf780ad947c3c151c76021d314934c3))
 * feature  **docs:** alert v2 documentation text (#DS-2343) ([#45](https://github.com/koobiq/angular-components/issues/45)) ([9e389c8](https://github.com/koobiq/angular-components/commit/9e389c83904349b9393bc47ec8d0392076f1db79))
 * feature  **input:** input password font -> mono (#DS-2502) ([#73](https://github.com/koobiq/angular-components/issues/73)) ([663b6b4](https://github.com/koobiq/angular-components/commit/663b6b4466fb515586acd51bc07ccc5a193e3612))
 * feature  **table:** added Table (#DS-1820) ([#72](https://github.com/koobiq/angular-components/issues/72)) ([1365df2](https://github.com/koobiq/angular-components/commit/1365df2d22695f73c5554e831530d0219e3818fb))

# 17.0.0-rc.4 (2024-05-31)

### Koobiq

 * bug fix  **alert:** removed fixed size (#DS-2507) ([#52](https://github.com/koobiq/angular-components/issues/52)) ([deec313](https://github.com/koobiq/angular-components/commit/deec313433a795ddecac1f45a107327ac467c3db))
 * bug fix  **chore:** removed trailing whitespace in generate-changelog folder ([#43](https://github.com/koobiq/angular-components/issues/43)) ([1ab320a](https://github.com/koobiq/angular-components/commit/1ab320a1190c486f159a01601473af65636cc028))
 * bug fix  **code-block:** scroll with keyboard (#DS-2336) ([#40](https://github.com/koobiq/angular-components/issues/40)) ([78389ed](https://github.com/koobiq/angular-components/commit/78389ed5d42fcb18ee2f365b7dc11104737b1c76))
 * bug fix  **docs,chore:** removed dependency from nodeJS version (#DS-2476) ([#44](https://github.com/koobiq/angular-components/issues/44)) ([741c1a4](https://github.com/koobiq/angular-components/commit/741c1a41fd0675844d87b66d560e86d74b165ea4))
 * bug fix  **docs:** layout styles override (#DS-2460) ([#50](https://github.com/koobiq/angular-components/issues/50)) ([4428101](https://github.com/koobiq/angular-components/commit/44281019efd7291c145dda28388206f54f7f4ad4))
 * bug fix  **docs:** updated icons path (#DS-2498) ([#51](https://github.com/koobiq/angular-components/issues/51)) ([eb0b03a](https://github.com/koobiq/angular-components/commit/eb0b03ab84095c8992d44d1e7cb3acc452952de5))
 * bug fix  **splitter:** Splitter isn't working with dynamic data (#DS-2487) ([#53](https://github.com/koobiq/angular-components/issues/53)) ([800ffce](https://github.com/koobiq/angular-components/commit/800ffcee54ed076a9e5d29c7a868727734c51c80))
 * bug fix  **textarea:** canGrow properties initialization (#DS-2452) ([#38](https://github.com/koobiq/angular-components/issues/38)) ([7a19c73](https://github.com/koobiq/angular-components/commit/7a19c7313e64c6a4f2a9d0f6ab56d419ba6e0d72))
 * feature  css-variables for colors (#DS-2338) WIP ([#41](https://github.com/koobiq/angular-components/issues/41)) ([dfc7580](https://github.com/koobiq/angular-components/commit/dfc7580d915d8c83cf3a4d567dead7fd9c378cb2))
 * feature  **docs:** Updating Docs for Datepicker & Timepicker (#DS-2398) ([#36](https://github.com/koobiq/angular-components/issues/36)) ([6cd7bce](https://github.com/koobiq/angular-components/commit/6cd7bceb713713b582d220cdb8a4fb40719672a0))
 * feature  **link:** added css-class for active state (#DS-2436) ([#34](https://github.com/koobiq/angular-components/issues/34)) ([68b2110](https://github.com/koobiq/angular-components/commit/68b2110f063b1f625746842a8cde4fd30b3f9684))
 * feature  **loader-overlay:** switched default filled to transparent (#DS-2024) ([#48](https://github.com/koobiq/angular-components/issues/48)) ([8c002a7](https://github.com/koobiq/angular-components/commit/8c002a76f6b81b102a5ebc1802a6bd53e480f1a5))
 * feature  **toast:** toast 2.0 (#DS-2360) ([#39](https://github.com/koobiq/angular-components/issues/39)) ([6eeab98](https://github.com/koobiq/angular-components/commit/6eeab988f65967c3efb03bdd41e63b58e90829ec))

# 17.0.0-rc.3 (2024-05-17)

### Koobiq

 * bug fix  **docs,toggle:** example for "big toggles" (#DS-2479) ([#22](https://github.com/koobiq/angular-components/issues/22)) ([9ac0a28](https://github.com/koobiq/angular-components/commit/9ac0a2837f8229f6ff1cc027d27e379211baeec7))
 * bug fix  **docs:** aligned img content to layout (#DS-2407) ([#25](https://github.com/koobiq/angular-components/issues/25)) ([b9b4a28](https://github.com/koobiq/angular-components/commit/b9b4a289d361ea74a993ed5e2abb47376b7ae481))
 * bug fix  **select, tree-select, dropdown:** dropdown slowly opening (#DS-2394) ([#18](https://github.com/koobiq/angular-components/issues/18)) ([bcf52a6](https://github.com/koobiq/angular-components/commit/bcf52a6f97e44e182f21bf42249c6d6bcc03b990))
 * bug fix  **textarea:** title & required attributes behavior (#DS-2449) ([#28](https://github.com/koobiq/angular-components/issues/28)) ([55b88d6](https://github.com/koobiq/angular-components/commit/55b88d6aff60c7cb675581590795ccaf52315cb4))
 * bug fix  **tokens:** changes according to new tokens structure (#DS-2306) ([#20](https://github.com/koobiq/angular-components/issues/20)) ([0c4428c](https://github.com/koobiq/angular-components/commit/0c4428c7cbe6340d1caff95ccd9b83332aa67dc6))
 * bug fix  **tooltip:** consider focus origin when show (#DS-2406) ([#33](https://github.com/koobiq/angular-components/issues/33)) ([7679ea6](https://github.com/koobiq/angular-components/commit/7679ea63e95c73e17163d13fca13395d0303f80c))
 * feature  **alert:** alert 2.0 (#DS-2342) ([#30](https://github.com/koobiq/angular-components/issues/30)) ([31146d9](https://github.com/koobiq/angular-components/commit/31146d9e90e9169c028f74803eab6e4c5eaf114e))
 * feature  **core:** Implement localization in DataSizePipe (#DS-2431) ([#26](https://github.com/koobiq/angular-components/issues/26)) ([8aecb01](https://github.com/koobiq/angular-components/commit/8aecb01586420c758fd18a7ed9922334be42b5f3))
 * feature  **docs:** added ToC to examples (#DS-2449) ([#27](https://github.com/koobiq/angular-components/issues/27)) ([d66682e](https://github.com/koobiq/angular-components/commit/d66682eac759bc518bf51d375ad25a50ce928697))
 * feature  **docs:** changing the order of tabs in the example code block (#DS-2477) ([#19](https://github.com/koobiq/angular-components/issues/19)) ([c626a34](https://github.com/koobiq/angular-components/commit/c626a3494035039935138c35373d49dcfacab95f))
 * feature  **styles:** added strong (#DS-2485) ([#29](https://github.com/koobiq/angular-components/issues/29)) ([5236932](https://github.com/koobiq/angular-components/commit/523693215e4137ed94535ab77b3f5579ecd464ad))

# 17.0.0-rc.2 "Casual Quacha" (2024-05-08)

### Koobiq

 * bug fix  **docs:** fix path for tokens builder ([b5c30bc](https://github.com/koobiq/angular-components/commit/b5c30bcaa429a913b90a38e665f9f0791a414482))
 * bug fix  **docs:** styles and animating for docs-sidenav ([0ca381c](https://github.com/koobiq/angular-components/commit/0ca381ce677ccb1dde6b65d01ca678d33c5422ec))
 * bug fix  **docs:** A hidden menu appears in the documentation on mobile(#DS-2397) ([#14](https://github.com/koobiq/angular-components/issues/14)) ([4aea3af](https://github.com/koobiq/angular-components/commit/4aea3af5ef178511753db17fe913316e739b492d))
 * bug fix  **select, tree-select:** the focus is not reset from the option (disabled=true) (#DS-2409) ([#6](https://github.com/koobiq/angular-components/issues/6)) ([0d65982](https://github.com/koobiq/angular-components/commit/0d659829e386aaf51443e2eca818d4746a99b9b1))
 * bug fix  **select:** button click works only on the second attempt (#DS-2443) ([#9](https://github.com/koobiq/angular-components/issues/9)) ([3adf99c](https://github.com/koobiq/angular-components/commit/3adf99c19ef9504e5cc16a53939db2f2c247176f))
 * bug fix  **select:** single element in the search is not highlighted (#DS-2450) ([#13](https://github.com/koobiq/angular-components/issues/13)) ([182b0d5](https://github.com/koobiq/angular-components/commit/182b0d57687f6edf579e934e66853208b989a2d1))
 * feature  **chore:** update tokens ([#17](https://github.com/koobiq/angular-components/issues/17)) ([f49ef74](https://github.com/koobiq/angular-components/commit/f49ef74852d222031acdf0b797f58afff8f94dcd))
 * feature  **ci:** added schematic for ng-add (#DS-2475) ([#16](https://github.com/koobiq/angular-components/issues/16)) ([0615572](https://github.com/koobiq/angular-components/commit/0615572869ef31a1d2c5e3df2862ea1f1cdab907))
 * feature  **docs,tree:** different multiple tree selection examples (#DS-2306) ([#12](https://github.com/koobiq/angular-components/issues/12)) ([db6cfe0](https://github.com/koobiq/angular-components/commit/db6cfe0aabf4d27570291f9c92f6391b2fbd7fa1))
 * feature  **file-upload:** control-value-accessor (#DS-2199) ([#10](https://github.com/koobiq/angular-components/issues/10)) ([5623ca2](https://github.com/koobiq/angular-components/commit/5623ca2b3e9c25b5e7f3e48c3b58546b8b3f115f))

# 17.0.0-rc.1 "Watery Jumps" (2024-04-28)

### Koobiq

 * feature  improve migration ([14002fb](https://github.com/koobiq/angular-components/commit/14002fbec67ec32528728a24e6235e7e67d0b3b4))

