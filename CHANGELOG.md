# Changelog

## [5.8.0](https://github.com/moodlehq/design-system/compare/design-system-v5.7.0...design-system-v5.8.0) (2026-12-16)


### Features

* Check generated files and Code Connect in CI ([#441](https://github.com/moodlehq/design-system/issues/441)) ([abef2b7](https://github.com/moodlehq/design-system/commit/abef2b7c24609224c2c782429a9f8cb1c368f791))
* Generate the component index from code with builtFrom ([#437](https://github.com/moodlehq/design-system/issues/437)) ([d8b2519](https://github.com/moodlehq/design-system/commit/d8b2519f694ccfd3988ef55b56265292d263de70))


### Bug Fixes

* Match guidance pages to package exports ([#438](https://github.com/moodlehq/design-system/issues/438)) ([a834da6](https://github.com/moodlehq/design-system/commit/a834da6aafcd14990e9b9060c7228d65c13904fd))
* **tokens:** Darken the danger focus ring to meet 3:1 contrast ([#442](https://github.com/moodlehq/design-system/issues/442)) ([70628e2](https://github.com/moodlehq/design-system/commit/70628e2aec0d4b879dc4d95670e5ba9a3a5173bc))

## [5.7.0](https://github.com/moodlehq/design-system/compare/design-system-v5.6.0...design-system-v5.7.0) (2026-12-15)


### Features

* **Internal:** Add scrim page backdrop component ([c8a2eb7](https://github.com/moodlehq/design-system/commit/c8a2eb7d3082bb5ae8827479c669e6f400d91c20))
* **Modal:** Introduce Modal ([72fa668](https://github.com/moodlehq/design-system/commit/72fa6682dde0438647e048a2dfe158db7ffb45aa))
* **Spinner:** Add new Spinner component ([#420](https://github.com/moodlehq/design-system/issues/420)) ([93a8684](https://github.com/moodlehq/design-system/commit/93a8684df144532e16ab6dba3f73853aa91f73fe))
* **tokens:** Add new Scrim tokens and the missing Grid tokens ([#431](https://github.com/moodlehq/design-system/issues/431)) ([46d40fb](https://github.com/moodlehq/design-system/commit/46d40fb87be23c9abd71b7af45cbdb786bf78c4d))


### Bug Fixes

* Add explicit .js extensions to relative imports for NodeNext consumers ([#421](https://github.com/moodlehq/design-system/issues/421)) ([f33c0db](https://github.com/moodlehq/design-system/commit/f33c0dbeb587f7fd641876fce2daa06be899b0e7))
* **CloseButton:** Show the icon in forced-colors mode ([f6a52f0](https://github.com/moodlehq/design-system/commit/f6a52f0e2b644e4d6795e943d963978f53ad8143))
* **Combobox:** Keep Esc inside the field until it has nothing to close or clear ([e1593da](https://github.com/moodlehq/design-system/commit/e1593da6dbc3f5948eac12312995179cf31d1ebb))
* **Dropdown:** Open the menu above the Modal layer ([c30e1d1](https://github.com/moodlehq/design-system/commit/c30e1d1bd96600d21aa47a24530ecee81ef852c0))
* **Input, Select, Textarea:** Update border and radius tokens ([#428](https://github.com/moodlehq/design-system/issues/428)) ([d95caf2](https://github.com/moodlehq/design-system/commit/d95caf2fee85e20891387d35c5ccedc394657c8b))
* **Internal:** Keep min()/max() out of LibSass's reach in the legacy SCSS bundle ([#443](https://github.com/moodlehq/design-system/issues/443)) ([f0352cd](https://github.com/moodlehq/design-system/commit/f0352cdd6b06aee9aaf40ea0094939fc62b17324))

## [5.6.0](https://github.com/moodlehq/design-system/compare/design-system-v5.5.0...design-system-v5.6.0) (2026-11-25)


### Features

* **ActivityIcon:** Allow custom icons within frame via escape hatch ([#396](https://github.com/moodlehq/design-system/issues/396)) ([df8e6a3](https://github.com/moodlehq/design-system/commit/df8e6a353313295abe9e41e643757e0dc730b355))
* **ComboBox:** Introduce new CB comp for searching values within a listbox ([24b870b](https://github.com/moodlehq/design-system/commit/24b870b603ab94d07388556f6d74219c5c75053c))
* **Dropdown:** Add lg size to the button trigger ([#414](https://github.com/moodlehq/design-system/issues/414)) ([a14c11c](https://github.com/moodlehq/design-system/commit/a14c11ced0940b313f64a8844de852f857cda3fb))
* **Inputs:** Updates required for combobox ([ab2c139](https://github.com/moodlehq/design-system/commit/ab2c139c9e6cc5f782378ef397c4b1dedef55d8b))
* **Internal:** Updates required for combobox ([0cc9060](https://github.com/moodlehq/design-system/commit/0cc9060165bf0870d639efc200a76ef4ab3e5519))
* **RadioGroup:** Add new RadioGroup component ([038d283](https://github.com/moodlehq/design-system/commit/038d283060896bf1afca3b1eb0fafb07604d3a64))
* **Select:** Add new Select component ([#400](https://github.com/moodlehq/design-system/issues/400)) ([51c7f7a](https://github.com/moodlehq/design-system/commit/51c7f7a5423fafe8f23b4dbc325d48b0e4e65c3b))
* Ship generated agent guidance with the package ([#382](https://github.com/moodlehq/design-system/issues/382)) ([5eab395](https://github.com/moodlehq/design-system/commit/5eab3958f7b35a2e7ed1be564cc24c4ca629f196))
* **tokens:** Add new tokens for Moodle Grid ([#397](https://github.com/moodlehq/design-system/issues/397)) ([e68bd9d](https://github.com/moodlehq/design-system/commit/e68bd9d781dc241f6f39620d6746f6cc200fbd25))


### Bug Fixes

* **Input, RadioGroup:** Focus the first invalid field on a failed submit ([b058abb](https://github.com/moodlehq/design-system/commit/b058abbd50dafffeb9129f7728d028279b230213))
* **Input:** Remove [class] inside :has() for scssphp compatibility ([#418](https://github.com/moodlehq/design-system/issues/418)) ([f158732](https://github.com/moodlehq/design-system/commit/f158732a758fc581bbc1fc7ea15f44829ce2f467))
* **Radio:** Outrank Bootstrap validation styles and keep caller descriptions ([35438d4](https://github.com/moodlehq/design-system/commit/35438d4369a8d559aed87869b514bc6da5630547))

## [5.5.0](https://github.com/moodlehq/design-system/compare/design-system-v5.4.0...design-system-v5.5.0) (2026-10-21)


### Features

* **ActivityIcon:** Add appearance prop for default or muted ([#377](https://github.com/moodlehq/design-system/issues/377)) ([81cddc1](https://github.com/moodlehq/design-system/commit/81cddc175617528affe5b404efb8cf08533a3de3))
* **ci:** Auto-build tokens on ZeroHeight token PRs ([52bdfd1](https://github.com/moodlehq/design-system/commit/52bdfd174de6e25008acd4955e88926b2f651f66))
* **Docs:** Update Storybook to display repo docs ([93cbdb0](https://github.com/moodlehq/design-system/commit/93cbdb0cbf90c6fdf6ec116c6c3f058f91ad54fc))
* **SearchInput:** Add opt-in search landmark ([3e7b810](https://github.com/moodlehq/design-system/commit/3e7b8106bc5031d5573def1a2fcb32900bc92551))


### Bug Fixes

* **Alert:** Resolve MSE dev checklist gaps ([#351](https://github.com/moodlehq/design-system/issues/351)) ([0b2700d](https://github.com/moodlehq/design-system/commit/0b2700d6b04f30c8b1c25301b3314285d3a2f85f))
* **Breadcrumb:** Resolve MSE dev checklist gaps ([#355](https://github.com/moodlehq/design-system/issues/355)) ([a1ea6bc](https://github.com/moodlehq/design-system/commit/a1ea6bc0f16d722d1ea8f7da8469cc259a3556c8))
* **FigmaCC:** Fix CC mappings and references ([83e5afa](https://github.com/moodlehq/design-system/commit/83e5afa094353b9465a5b566d389c86fc615c63f))
* **FigmaCC:** Update to meet new instructions ([49a3b82](https://github.com/moodlehq/design-system/commit/49a3b826f9e3672a6fc04a10de30b16676b12915))
* **SearchInput:** Prevent empty submit on Enter ([0afc610](https://github.com/moodlehq/design-system/commit/0afc6109b4fd387cfdbec9a54d1ead8928d7265b))
* **Switch:** Match label padding and typography tokens to Figma ([#369](https://github.com/moodlehq/design-system/issues/369)) ([48b72ea](https://github.com/moodlehq/design-system/commit/48b72eaf7731dbca7390ea3382254b86bd701703))
* **Textarea:** Resolve MSE dev checklist gaps ([#349](https://github.com/moodlehq/design-system/issues/349)) ([3a53f41](https://github.com/moodlehq/design-system/commit/3a53f41e81f29726a49009f2ff60bd72c600615a))
* **tokens:** Emit stroke weight tokens as px ([#370](https://github.com/moodlehq/design-system/issues/370)) ([8497718](https://github.com/moodlehq/design-system/commit/849771886ee0744e60ba6fd527f77630dd6acb9a))

## [5.4.0](https://github.com/moodlehq/design-system/compare/design-system-v5.3.0...design-system-v5.4.0) (2026-10-05)


### Features

* **Alert:** Add new Alert component ([#318](https://github.com/moodlehq/design-system/issues/318)) ([2919cfb](https://github.com/moodlehq/design-system/commit/2919cfbddcb7eda747d51f0223915c2de04537eb))
* **Input, PasswordInput:** Add new components ([#329](https://github.com/moodlehq/design-system/issues/329)) ([725da6e](https://github.com/moodlehq/design-system/commit/725da6e4b29727b7fad4e63759d868ea40885ca4))
* **Link:** Add new Inline variant ([#319](https://github.com/moodlehq/design-system/issues/319)) ([1470419](https://github.com/moodlehq/design-system/commit/14704193c4c684b4fd32e0e99704ffb7dbefe22d))
* **SearchInput:** Add new SearchInput component ([#338](https://github.com/moodlehq/design-system/issues/338)) ([32772cf](https://github.com/moodlehq/design-system/commit/32772cf6b8f81eec0ae0598fe8a6a32830d5e019))
* **Tag:** Introduce new Tag component ([#345](https://github.com/moodlehq/design-system/issues/345)) ([8b0563d](https://github.com/moodlehq/design-system/commit/8b0563d091384b74ac9bc01ae5f98b39ce7affb1))
* **Textarea:** Add new Textarea component ([#321](https://github.com/moodlehq/design-system/issues/321)) ([7b2b680](https://github.com/moodlehq/design-system/commit/7b2b680f42e26b43d9faee25b4ec7683b52ba421))


### Bug Fixes

* **Badge, Link:** Increase specificity on the class selectors ([#322](https://github.com/moodlehq/design-system/issues/322)) ([3d356fd](https://github.com/moodlehq/design-system/commit/3d356fd39eeda7b4f51547ed5e74ce045b1d88ae))
* **ci:** Use sentence-case commit message in ZeroHeight docs sync ([#343](https://github.com/moodlehq/design-system/issues/343)) ([0530ed8](https://github.com/moodlehq/design-system/commit/0530ed89bab03a3cf45155ea72a40ec8096dc8ee))
* **CloseButton:** Replace opacity states with colour tokens ([#337](https://github.com/moodlehq/design-system/issues/337)) ([ac0c733](https://github.com/moodlehq/design-system/commit/ac0c7330ebaef2ba12151b3e65ff4ed47a37a067))
* **PasswordInput:** Align eye icon canvas size for consistent toggle sizing ([#341](https://github.com/moodlehq/design-system/issues/341)) ([b9a735e](https://github.com/moodlehq/design-system/commit/b9a735e7c6be01d9bbe22e91308ff3e51c8c2f9f))
* **Textarea:** Suppress invalid state when disabled or readOnly ([#333](https://github.com/moodlehq/design-system/issues/333)) ([7a97c81](https://github.com/moodlehq/design-system/commit/7a97c814394ddf342f5961c2aff0372454acd530))

## [5.3.0](https://github.com/moodlehq/design-system/compare/design-system-v5.2.0...design-system-v5.3.0) (2026-08-14)


### Features

* **Breadcrumb:** Introduce new component ([#305](https://github.com/moodlehq/design-system/issues/305)) ([dfa864c](https://github.com/moodlehq/design-system/commit/dfa864cc6e8526df9a08b5cb71c4cecc195d2852))
* **Dropdown:** Add Dropdown component suite ([#281](https://github.com/moodlehq/design-system/issues/281)) ([548b325](https://github.com/moodlehq/design-system/commit/548b3253f6184cb4f5d054fc84e65b64c63ad4c3))
* **Switch:** Add new Switch component ([#291](https://github.com/moodlehq/design-system/issues/291)) ([d03e4cb](https://github.com/moodlehq/design-system/commit/d03e4cb7a723ebd3c3c981f22a414bda19074f9e))
* **Tooltip:** Add new Tooltip component ([#279](https://github.com/moodlehq/design-system/issues/279)) ([5646f8a](https://github.com/moodlehq/design-system/commit/5646f8abfda87ba39b00926dc276942b471a7cba))


### Bug Fixes

* **Radio, Checkbox:** Fix alignment issues ([#299](https://github.com/moodlehq/design-system/issues/299)) ([6f06fd8](https://github.com/moodlehq/design-system/commit/6f06fd89ae0f32ad1c078b871b4df5a6e1494638))

## [5.2.0](https://github.com/moodlehq/design-system/compare/design-system-v5.1.2...design-system-v5.2.0) (2026-08-04)


### Features

* **Tokens:** Add new tokens for Tooltip and Switch component ([#293](https://github.com/moodlehq/design-system/issues/293)) ([f9b8d79](https://github.com/moodlehq/design-system/commit/f9b8d7963ae9572354bf9296da9ab2d9272ba0f2))
* **Tokens:** Provide Noto Sans JP font token for consumers ([#301](https://github.com/moodlehq/design-system/issues/301)) ([c6e41b7](https://github.com/moodlehq/design-system/commit/c6e41b7bc47144377ff834a1eea2a8c7f451de26))


### Bug Fixes

* **Typescript:** Add optional TypeScript peer dependency ([#292](https://github.com/moodlehq/design-system/issues/292)) ([4a71341](https://github.com/moodlehq/design-system/commit/4a71341ecc87f829e16e74af481ab0ab9645394b))

## [5.1.2](https://github.com/moodlehq/design-system/compare/design-system-v5.1.1...design-system-v5.1.2) (2026-07-09)


### Miscellaneous Chores

* Release 5.1.2 ([1355f1e](https://github.com/moodlehq/design-system/commit/1355f1e19adad7775a58d143755c889410f7590e))

## [5.1.1](https://github.com/moodlehq/design-system/compare/design-system-v5.1.0...design-system-v5.1.1) (2026-07-09)


### Bug Fixes

* **Avatar:** Update example image declaration ([#274](https://github.com/moodlehq/design-system/issues/274)) ([c2fe0b3](https://github.com/moodlehq/design-system/commit/c2fe0b3bbe6bbd1d68b0384d87da645076741097))
* **Button:** Change border radius for small button size and update some colors ([#280](https://github.com/moodlehq/design-system/issues/280)) ([3544657](https://github.com/moodlehq/design-system/commit/3544657297c9ab16a40e194729857a4c58c787a0))
* **FavouriteButton:** Adjust the color from text-default to text-subtle ([#275](https://github.com/moodlehq/design-system/issues/275)) ([74a75b9](https://github.com/moodlehq/design-system/commit/74a75b97f8b600ffbfb413a01a86c5ed4a000c56))

## [5.1.0](https://github.com/moodlehq/design-system/compare/design-system-v5.0.0...design-system-v5.1.0) (2026-07-02)


### Features

* **Avatar:** Introduce the Avatar component ([#268](https://github.com/moodlehq/design-system/issues/268)) ([ee365c1](https://github.com/moodlehq/design-system/commit/ee365c19fe991066087a5775268df71cd805e183))
* **Tokens:** Add new tokens for avatars ([#270](https://github.com/moodlehq/design-system/issues/270)) ([22101af](https://github.com/moodlehq/design-system/commit/22101afb678de7e05073fe13b88469117c13c1fc))


### Bug Fixes

* **Button:** Update border radius tokens for md & lg variants ([#273](https://github.com/moodlehq/design-system/issues/273)) ([2ea27bc](https://github.com/moodlehq/design-system/commit/2ea27bcb2f85fcb1d3e3d5eab86d851dd88582b0))
* **Link:** Prevent Storybook iframe navigation in play tests ([#267](https://github.com/moodlehq/design-system/issues/267)) ([73b36a2](https://github.com/moodlehq/design-system/commit/73b36a2ebad1931858c0087e300b0532af9e1895))
* **SVG:** Resolve missing SVGs in the production build ([#269](https://github.com/moodlehq/design-system/issues/269)) ([e3690ed](https://github.com/moodlehq/design-system/commit/e3690ed3dc35c9c8d30fa32715ffb4eb08814dab))

## [5.0.0](https://github.com/moodlehq/design-system/compare/design-system-v4.1.0...design-system-v5.0.0) (2026-06-24)


### ⚠ BREAKING CHANGES

* **Components:** Built token files moved from /tokens to /dist/tokens
* **ActivityIcon:** `variant` prop is now renamed to `container` to be more reflective of its purpose.

### Features

* **AI:** Improve AI Agent context window usage ([#252](https://github.com/moodlehq/design-system/issues/252)) ([210d428](https://github.com/moodlehq/design-system/commit/210d428bed134eaf98f5cdb01315af34817c4e87))
* **Choicebox:** Introduce Choicebox as a detailed radio input type ([#263](https://github.com/moodlehq/design-system/issues/263)) ([7c8ddd9](https://github.com/moodlehq/design-system/commit/7c8ddd942df53ac3abf67fff4c8ae94e3fa286c2))
* **Components:** Entrypoint for the component-only styling assets ([#253](https://github.com/moodlehq/design-system/issues/253)) ([524bde6](https://github.com/moodlehq/design-system/commit/524bde6b65ce52ea3936b211956259e8a7494826))
* **FavouriteButton:** Add new FavouriteButton component ([#259](https://github.com/moodlehq/design-system/issues/259)) ([36d2f74](https://github.com/moodlehq/design-system/commit/36d2f748e74a8260f44043047c9447f751591f2c))
* **Link:** Add new link component ([#256](https://github.com/moodlehq/design-system/issues/256)) ([6b0c226](https://github.com/moodlehq/design-system/commit/6b0c226ac09473b92727f58d6c094cf33ffa1e0e))
* **NavPill:** Add new NavPill component ([#261](https://github.com/moodlehq/design-system/issues/261)) ([88d9008](https://github.com/moodlehq/design-system/commit/88d9008d0850ac1f29b6eed6bf94d321be72d667))
* **Pagination:** Introduce pagination component ([#241](https://github.com/moodlehq/design-system/issues/241)) ([ecc325c](https://github.com/moodlehq/design-system/commit/ecc325c11ffdc52e75730e51a3e4bbc746723cac))
* **ProgressBar:** Add new ProgressBar component ([#243](https://github.com/moodlehq/design-system/issues/243)) ([b855b6e](https://github.com/moodlehq/design-system/commit/b855b6e898a3d78f5062e9f4a0b5945bcc1eb7b5))


### Documentation

* **ActivityIcon:** Improve stories listing in Storybook ([#232](https://github.com/moodlehq/design-system/issues/232)) ([a7a6553](https://github.com/moodlehq/design-system/commit/a7a65534bb9d523d64f9965c10332a37980a4877))

## [4.1.0](https://github.com/moodlehq/design-system/compare/design-system-v4.0.0...design-system-v4.1.0) (2026-06-11)


### Features

* **fonts:** Update from Roboto to Noto Sans ([#248](https://github.com/moodlehq/design-system/issues/248)) ([6a621bd](https://github.com/moodlehq/design-system/commit/6a621bdb492261e1e89304ac69b7c1cf0b5ee9f6))
* **Storybook:** Enable the MCP addon for storybook ([#249](https://github.com/moodlehq/design-system/issues/249)) ([0ed4900](https://github.com/moodlehq/design-system/commit/0ed490069b5f351432b438681d3034d5d5c71bb6))


### Bug Fixes

* **Badge:** Remove accidental import of css within component file ([#244](https://github.com/moodlehq/design-system/issues/244)) ([b6a7f89](https://github.com/moodlehq/design-system/commit/b6a7f89d6e48f33f2c53607e968f7cf123ee0e80))

## [4.0.0](https://github.com/moodlehq/design-system/compare/design-system-v3.2.0...design-system-v4.0.0) (2026-05-27)


### ⚠ BREAKING CHANGES

* **Button:** Button icons must be <i> or <svg>; use startIcon or endIcon, not both.

### Features

* **Badge:** Add new Badge component ([#213](https://github.com/moodlehq/design-system/issues/213)) ([d8dba76](https://github.com/moodlehq/design-system/commit/d8dba76b190764694a297287a673b953fb84a670))
* **Button:** Revamped the Button for production use ([#208](https://github.com/moodlehq/design-system/issues/208)) ([69500f9](https://github.com/moodlehq/design-system/commit/69500f93a3f6a10961ebc17f6a662f6559945ec3))
* **Checkbox:** Add Checkbox component ([#216](https://github.com/moodlehq/design-system/issues/216)) ([e163e41](https://github.com/moodlehq/design-system/commit/e163e414fded11ef57c4c62059e6417f60d557ee))
* **Tokens:** Build CSS variables at run-time from SCSS ([#222](https://github.com/moodlehq/design-system/issues/222)) ([a9c5987](https://github.com/moodlehq/design-system/commit/a9c5987a2462a656efdbe7a23dec03048b8758ea))


### Bug Fixes

* **Tokens:** Darken info default color for a11y ([#233](https://github.com/moodlehq/design-system/issues/233)) ([d841e56](https://github.com/moodlehq/design-system/commit/d841e5636fad32a340da46bf97de38b22776b904))

## [3.2.0](https://github.com/moodlehq/design-system/compare/design-system-v3.1.0...design-system-v3.2.0) (2026-05-20)


### Features

* **Tokens:** Add new typography tokens for extra-small line heights ([#229](https://github.com/moodlehq/design-system/issues/229)) ([4d4a4df](https://github.com/moodlehq/design-system/commit/4d4a4df9d6ea25c90473f4cabfb0d34bd86d94ed))
* **Tokens:** Update primitives & color tokens ([#220](https://github.com/moodlehq/design-system/issues/220)) ([1c62a0b](https://github.com/moodlehq/design-system/commit/1c62a0b0546e2734ee0c873b45fb91461be0df25))

## [3.1.0](https://github.com/moodlehq/design-system/compare/design-system-v3.0.0...design-system-v3.1.0) (2026-05-13)


### Features

* **activity-icon:** Add new ActivityIcon component ([#205](https://github.com/moodlehq/design-system/issues/205)) ([197e55f](https://github.com/moodlehq/design-system/commit/197e55fbb53d79cb7b374a77e875a90186533989))

## [3.0.0](https://github.com/moodlehq/design-system/compare/design-system-v2.1.1...design-system-v3.0.0) (2026-05-06)


### ⚠ BREAKING CHANGES

* **components:** ButtonProps.variant is now typed as ButtonVariant instead of string. Consumers passing an arbitrary string will get a type error. Runtime behaviour is unchanged — invalid values still fall back to "primary".

### Features

* Add automated ZeroHeight design system docs sync ([#194](https://github.com/moodlehq/design-system/issues/194)) ([1e6196f](https://github.com/moodlehq/design-system/commit/1e6196f806c16f2f49d04a6af4d0a7ad0032808c))
* Add status marker for components on storybook ([#169](https://github.com/moodlehq/design-system/issues/169)) ([53ff6c3](https://github.com/moodlehq/design-system/commit/53ff6c31d7ce9218367f1ce243122385f8737a9a))
* **AI:** Add AI agent tooling for streamlined co-working  ([#154](https://github.com/moodlehq/design-system/issues/154)) ([a8b10f5](https://github.com/moodlehq/design-system/commit/a8b10f52937c3f969a08d097c32626dd5f819000))
* **close-button:** Add new CloseButton component ([#191](https://github.com/moodlehq/design-system/issues/191)) ([6fdfc77](https://github.com/moodlehq/design-system/commit/6fdfc77584359f86fec1882962dd27adef5d220b))
* **components:** Component library foundations — build, Button API, and authoring guidelines ([#177](https://github.com/moodlehq/design-system/issues/177)) ([42322f7](https://github.com/moodlehq/design-system/commit/42322f721414937d13bef9cc21287cfbfdd5a8a3))
* **icons:** Add fontawesome for storybook ([#178](https://github.com/moodlehq/design-system/issues/178)) ([fd8b04e](https://github.com/moodlehq/design-system/commit/fd8b04e9d368a3fc5802af15d4ae5a837b2da927))
* **Radio:** Include new Radio input component ([#185](https://github.com/moodlehq/design-system/issues/185)) ([c4c3750](https://github.com/moodlehq/design-system/commit/c4c3750eef692e1da92b2789932212859c82e77a))
* **tokens:** Add breakpoints and adjust shadow colour opacities ([#171](https://github.com/moodlehq/design-system/issues/171)) ([584be7f](https://github.com/moodlehq/design-system/commit/584be7fa6c95f5fad5506efc3cb03dbeb7c70d0b))
* **Tokens:** Add color tokens & spacing tokens ([#193](https://github.com/moodlehq/design-system/issues/193)) ([b7a86a6](https://github.com/moodlehq/design-system/commit/b7a86a62162b94f840942eba273c43b831b9fa93))
* **Tokens:** Add new activity icon tokens and modify sizing values ([#179](https://github.com/moodlehq/design-system/issues/179)) ([713a63f](https://github.com/moodlehq/design-system/commit/713a63f0f3c3233fcd9e0b93092207e71d55d361))


### Bug Fixes

* **AI:** Add i18n guidance to instructions ([#157](https://github.com/moodlehq/design-system/issues/157)) ([bd21822](https://github.com/moodlehq/design-system/commit/bd21822fec34f9d63dad8fa2f1c8cc9ac9d84d58))
* **Radio:** Align build output with other components ([#207](https://github.com/moodlehq/design-system/issues/207)) ([ebb149e](https://github.com/moodlehq/design-system/commit/ebb149e4fd8bdb7634e46769e568cd5703d7216c))

## [2.1.1](https://github.com/moodlehq/design-system/compare/design-system-v2.1.0...design-system-v2.1.1) (2026-03-12)


### Bug Fixes

* **Build:** Publish the correct build ([#148](https://github.com/moodlehq/design-system/issues/148)) ([0c0dc44](https://github.com/moodlehq/design-system/commit/0c0dc44912cbf08ce1a1811d2765dcfef37a17bd))

## [2.1.0](https://github.com/moodlehq/design-system/compare/design-system-v2.0.0...design-system-v2.1.0) (2026-03-11)


### Features

* **Button:** Update example component no longer need React-BS ([#145](https://github.com/moodlehq/design-system/issues/145)) ([670a1f3](https://github.com/moodlehq/design-system/commit/670a1f3dea47bd48d0e6c1828d91cafcbf08465c))
* **tokens:** SCSS tokens are now themeable with the !default feature ([#144](https://github.com/moodlehq/design-system/issues/144)) ([759e34b](https://github.com/moodlehq/design-system/commit/759e34b12b4b015c4fd857746129f55d693b75da))

## [2.0.0](https://github.com/moodlehq/design-system/compare/design-system-v1.0.0...design-system-v2.0.0) (2026-03-06)


### ⚠ BREAKING CHANGES

* **Build:** Core LMS compatibility improvements ([#141](https://github.com/moodlehq/design-system/issues/141))
* **fonts:** Several font tokens are removed and replaced. Consumers must update their consumption on typography tokens. New guides added in the README of how to setup fonts properly

### Bug Fixes

* **fonts:** Rework font tokens to be usable for css attributes ([#130](https://github.com/moodlehq/design-system/issues/130)) ([196f245](https://github.com/moodlehq/design-system/commit/196f2450f91becd62909e64b480ada2323a3a98a))


### Miscellaneous Chores

* **Build:** Core LMS compatibility improvements ([#141](https://github.com/moodlehq/design-system/issues/141)) ([a024d30](https://github.com/moodlehq/design-system/commit/a024d30d39e577ec17710736e3f756bb413ad8f1))

## [1.0.0](https://github.com/moodlehq/design-system/compare/design-system-v0.1.0...design-system-v1.0.0) (2026-02-06)


### ⚠ BREAKING CHANGES

* **tokens:** brand colors tokens no longer exists

### Features

* **tokens:** First release of tokens for standalone consumptions ([#103](https://github.com/moodlehq/design-system/issues/103)) ([6f48a7c](https://github.com/moodlehq/design-system/commit/6f48a7cf46da980eee26ed6bb18d93bb10c1cbc8))


### Bug Fixes

* **button:** Adjust css to the renamed tokens ([#108](https://github.com/moodlehq/design-system/issues/108)) ([870b421](https://github.com/moodlehq/design-system/commit/870b421416e06cdccbd61b95803c7d526f7d90e7))
* **tokens:** Typo fix on a token group name ([#101](https://github.com/moodlehq/design-system/issues/101)) ([31e81da](https://github.com/moodlehq/design-system/commit/31e81da242af3a36b3db0fe2da24a7fa88491f41))


### Miscellaneous Chores

* **tokens:** Removed brand colors from tokens ([#111](https://github.com/moodlehq/design-system/issues/111)) ([74f34f0](https://github.com/moodlehq/design-system/commit/74f34f0ef3b3c333a8431940bd421f8258f9d471))

## [0.1.0](https://github.com/moodlehq/design-system/compare/design-system-v0.0.2...design-system-v0.1.0) (2025-12-22)


### Features

* Add and relocate community insight files ([#69](https://github.com/moodlehq/design-system/issues/69)) ([1fdd1b2](https://github.com/moodlehq/design-system/commit/1fdd1b2e09ec0db54d7ba188821e1e8eea6300f6))
* **button:** Improve variant restriction and tidy up unit tests ([#56](https://github.com/moodlehq/design-system/issues/56)) ([465cb7b](https://github.com/moodlehq/design-system/commit/465cb7be3d37e9db2ba3727713a8e8f1ecdbadb8))
* **Security:** Improvements suggested by OSSF Scorecard ([#55](https://github.com/moodlehq/design-system/issues/55)) ([89b3d37](https://github.com/moodlehq/design-system/commit/89b3d37e236aa8b89981d2fb31b6d30fcc51bb70))


### Bug Fixes

* **button:** Remove the border from bootstrap when clicked (MDS-263) ([#49](https://github.com/moodlehq/design-system/issues/49)) ([d2346ae](https://github.com/moodlehq/design-system/commit/d2346aeed0bf0dd40b13c3fefe1c8f5e4d4638b0))
* **GHA:** Add id-token permission to the StoryBook deploy ([#63](https://github.com/moodlehq/design-system/issues/63)) ([0655a78](https://github.com/moodlehq/design-system/commit/0655a78feb35adb884091cf8329bce76625ee8b1))


### Reverts

* **#48:** Revert the previous merge due to merge message([#52](https://github.com/moodlehq/design-system/issues/52)) ([15b4af1](https://github.com/moodlehq/design-system/commit/15b4af19c440144964ae14f214d90e9638cbd35c))


### Miscellaneous Chores

* release 0.0.1 ([c82de7a](https://github.com/moodlehq/design-system/commit/c82de7af2849bbd3620350ba573ea89bfc29ab29))
* Release 0.1.0 ([#78](https://github.com/moodlehq/design-system/issues/78)) ([3a91749](https://github.com/moodlehq/design-system/commit/3a91749c95a62c14667aa74b5bb4f14a642b9998))

## [0.0.2](https://github.com/moodlehq/design-system/compare/v0.0.1...v0.0.2) (2025-12-03)


### Bug Fixes

* **button:** Remove the border from bootstrap when clicked (MDS-263) ([#49](https://github.com/moodlehq/design-system/issues/49)) ([d2346ae](https://github.com/moodlehq/design-system/commit/d2346aeed0bf0dd40b13c3fefe1c8f5e4d4638b0))


### Reverts

* **#48:** Revert the previous merge due to merge message([#52](https://github.com/moodlehq/design-system/issues/52)) ([15b4af1](https://github.com/moodlehq/design-system/commit/15b4af19c440144964ae14f214d90e9638cbd35c))

## 0.0.1 (2025-12-02)


### Miscellaneous Chores

* release 0.0.1 ([c82de7a](https://github.com/moodlehq/design-system/commit/c82de7af2849bbd3620350ba573ea89bfc29ab29))
