# Changelog

## [0.1.20](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.19...relay-workflows-lib@v0.1.20) (2026-12-11)


### Bug Fixes

* **workflows-ui:** update frontend with graph proxy changes ([6828a82](https://github.com/DiamondLightSource/workflows/commit/6828a827bdb92e1bb9f7f0d27958dae23272148d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @diamondlightsource/workflows-lib-shared bumped to 0.1.3
    * workflows-lib bumped to 0.1.16

## [0.1.19](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.18...relay-workflows-lib@v0.1.19) (2026-11-17)

### Bug Fixes

- **ci:** limit excessive vitest workers causing test timeouts ([8f3062a](https://github.com/DiamondLightSource/workflows/commit/8f3062a17d371e580617d2a02081ce7ff868598a))
- **relay-workflows-lib,workflows-lib:** fix linter errors ([7d81823](https://github.com/DiamondLightSource/workflows/commit/7d8182394aecbba3003a94a3867a03f769b8c2f7))

### Dependencies

- The following workspace dependencies were updated
  - dependencies
    - @diamondlightsource/workflows-lib-shared bumped from ^0.1.1 to ^0.1.2
    - workflows-lib bumped from ^0.1.14 to ^0.1.15

## [0.1.18](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.17...relay-workflows-lib@v0.1.18) (2026-10-29)

### Features

- **frontend:** enable release please node workspace plugin ([4d31d3a](https://github.com/DiamondLightSource/workflows/commit/4d31d3ad3ff7f9356a77d0e872fa15061184d6bc))
- **workflows user interface:** add visit to trigger accordion display ([dd9bac4](https://github.com/DiamondLightSource/workflows/commit/dd9bac4c9344a7e4a12ff6c6a09a4c375de71420))

### Bug Fixes

- **workflows user interface:** remove error message on sucessful trigger toggle ([831ed96](https://github.com/DiamondLightSource/workflows/commit/831ed96adc11523f52eda9d27421c3129a8097a1))

### Dependencies

- The following workspace dependencies were updated
  - dependencies
    - workflows-lib bumped from ^0.1.13 to ^0.1.14

## [0.1.17](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.16...relay-workflows-lib@v0.1.17) (2026-10-21)

### Features

- **workflows user interface:** add button to stop workflows ([7d07a4e](https://github.com/DiamondLightSource/workflows/commit/7d07a4ee6d8c8cb874e4c1fc5a7d419cde79e405))
- **workflows user interface:** add error messages for when trigger enabled mutation fails ([ad12551](https://github.com/DiamondLightSource/workflows/commit/ad125512bc4e2451f29fcfa5d4b4c57d8d2c2abf))
- **workflows user interface:** make ticking checkbox toggle trigger enabled ([be1c66e](https://github.com/DiamondLightSource/workflows/commit/be1c66e4afd3289f7a50e127cc6ca89703d28ad3))
- **workflows user interface:** make ticking checkbox toggle trigger enabled ([be1c66e](https://github.com/DiamondLightSource/workflows/commit/be1c66e4afd3289f7a50e127cc6ca89703d28ad3))
- **workflows user interface:** show trigger creator in list ([c4d05fe](https://github.com/DiamondLightSource/workflows/commit/c4d05fedd2d608c265e72559afe108f00658c8fa))

### Bug Fixes

- **worfklows user interface:** clear error on successful cancellation ([7d07a4e](https://github.com/DiamondLightSource/workflows/commit/7d07a4ee6d8c8cb874e4c1fc5a7d419cde79e405))
- **workflows user interface:** set loading on request ([7d07a4e](https://github.com/DiamondLightSource/workflows/commit/7d07a4ee6d8c8cb874e4c1fc5a7d419cde79e405))

## [0.1.16](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.15...relay-workflows-lib@v0.1.16) (2026-10-01)

### Features

- **forms:** support schema-driven template parameter autofill from URL ([1938922](https://github.com/DiamondLightSource/workflows/commit/1938922cd7ed706aefcd38363bad7b528e5c18a9))

### Bug Fixes

- **workflow user interface:** reset task flow view after panel resize ([b00b4b4](https://github.com/DiamondLightSource/workflows/commit/b00b4b4636278d7b8cccc90f40ed0c5b786bcc88))
- **workflow user interface:** reset task flow view after panel resize ([1d9eb1a](https://github.com/DiamondLightSource/workflows/commit/1d9eb1a836982e01ddebaa9512ad675542de692d))

## [0.1.15](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.14...relay-workflows-lib@v0.1.15) (2026-09-24)

### Features

- **dashboard:** user info is displayed in nav bar when using auth-gateway ([8c7302f](https://github.com/DiamondLightSource/workflows/commit/8c7302fdd1ad72feb9f92a5c15bcca7e00535905))
- display workflow submission time in the workflows list ([93ad2e5](https://github.com/DiamondLightSource/workflows/commit/93ad2e556d791d937251114b2f21d610d2cc78f8))
- **frontend:** add basic trigger list ([e7fac1f](https://github.com/DiamondLightSource/workflows/commit/e7fac1fdae33244e81f509c01969f63dbfe2c18a))
- **frontend:** add feature flag for dashboard to connect via auth-gateway ([79cfa5d](https://github.com/DiamondLightSource/workflows/commit/79cfa5d81be71932c5e36b23bc7c1ac48b63b74f))
- **frontend:** add task log viewer ([07a5a36](https://github.com/DiamondLightSource/workflows/commit/07a5a36160914f3078fa69d91ea32bb3004e17cd))
- **frontend:** added boilerplate for shared module ([ac54f57](https://github.com/DiamondLightSource/workflows/commit/ac54f57f06045bb73ef930c75043a1ad0d91d462))
- **frontend:** remove session ID from navbar ([741480a](https://github.com/DiamondLightSource/workflows/commit/741480a387be5980cb33348953da9ee87eb94d40))
- **graph-proxy:** add workflowById field ([e761aea](https://github.com/DiamondLightSource/workflows/commit/e761aea32e03041c180d9a6ee5a2adcc835364b7))
- **trigger:** add enabled icon to list elements ([d8a1d6e](https://github.com/DiamondLightSource/workflows/commit/d8a1d6edc2c7d76fa86375d94013f096137876ac))
- **trigger:** add enabled to query ([6795dc4](https://github.com/DiamondLightSource/workflows/commit/6795dc4565f2b755118661df3f9a07bcafba5d06))
- **Workflows User Interface:** improve workflow list metadata layout ([2ae8c6a](https://github.com/DiamondLightSource/workflows/commit/2ae8c6a3e3a30154deb5c406e3805e147de64ed9))
- **Workflows User Interface:** select and deselect a click by cliking on it ([29f09b4](https://github.com/DiamondLightSource/workflows/commit/29f09b4f8fbbc26c0cad863dc7a2f690d269e44a))

### Bug Fixes

- **dashboard:** fix dead-code elimination bug breaking USE_AUTH_GATEWAY flag ([8df18af](https://github.com/DiamondLightSource/workflows/commit/8df18af9292e8cc6afc763f425d7e3e3fcdd1b36))
- **frontend:** change authGatewayUrl in charts and frontend ([d497e71](https://github.com/DiamondLightSource/workflows/commit/d497e7108a81c9590d0882a89658aa0096e9637c))
- **frontend:** fix CORS issue running frontend locally with keycloak-js ([93fc38e](https://github.com/DiamondLightSource/workflows/commit/93fc38e5480cfae11f1d4f0a8b067803ff6a29aa))
- **frontend:** move SubmittedMessagesList to relay-workflows-lib ([9ee038b](https://github.com/DiamondLightSource/workflows/commit/9ee038b7c87c3d6f9b4a55f779a452e09468e588))
- msg for tasks without a log ([885ae85](https://github.com/DiamondLightSource/workflows/commit/885ae858920603be9868fe6808765de5d2fa86e0))
- **Workflows User Interface:** proper handling of task logs that has no archieve ([de1aff9](https://github.com/DiamondLightSource/workflows/commit/de1aff93e9728f5376f476a711e2f59f97692356))

### Reverts

- bump the minor group across 1 directory with 23 updates ([6236a65](https://github.com/DiamondLightSource/workflows/commit/6236a6525b9661df22d2baf80fae154ad51aec31))

## [0.1.13](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.12...relay-workflows-lib@v0.1.13) (2026-09-17)

### Features

- **trigger:** add enabled icon to list elements ([d8a1d6e](https://github.com/DiamondLightSource/workflows/commit/d8a1d6edc2c7d76fa86375d94013f096137876ac))
- **trigger:** add enabled to query ([6795dc4](https://github.com/DiamondLightSource/workflows/commit/6795dc4565f2b755118661df3f9a07bcafba5d06))
- **Workflows User Interface:** improve workflow list metadata layout ([2ae8c6a](https://github.com/DiamondLightSource/workflows/commit/2ae8c6a3e3a30154deb5c406e3805e147de64ed9))
- **Workflows User Interface:** select and deselect a click by cliking on it ([29f09b4](https://github.com/DiamondLightSource/workflows/commit/29f09b4f8fbbc26c0cad863dc7a2f690d269e44a))

## [0.1.12](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.11...relay-workflows-lib@v0.1.12) (2026-09-07)

### Features

- **frontend:** add task log viewer ([07a5a36](https://github.com/DiamondLightSource/workflows/commit/07a5a36160914f3078fa69d91ea32bb3004e17cd))

## [0.1.11](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.10...relay-workflows-lib@v0.1.11) (2026-09-01)

### Features

- **frontend:** add basic trigger list ([e7fac1f](https://github.com/DiamondLightSource/workflows/commit/e7fac1fdae33244e81f509c01969f63dbfe2c18a))
- **frontend:** remove session ID from navbar ([741480a](https://github.com/DiamondLightSource/workflows/commit/741480a387be5980cb33348953da9ee87eb94d40))

## [0.1.10](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.9...relay-workflows-lib@v0.1.10) (2026-08-20)

### Features

- **dashboard:** user info is displayed in nav bar when using auth-gateway ([8c7302f](https://github.com/DiamondLightSource/workflows/commit/8c7302fdd1ad72feb9f92a5c15bcca7e00535905))
- display workflow submission time in the workflows list ([93ad2e5](https://github.com/DiamondLightSource/workflows/commit/93ad2e556d791d937251114b2f21d610d2cc78f8))
- **frontend:** added boilerplate for shared module ([ac54f57](https://github.com/DiamondLightSource/workflows/commit/ac54f57f06045bb73ef930c75043a1ad0d91d462))

### Bug Fixes

- **frontend:** change authGatewayUrl in charts and frontend ([d497e71](https://github.com/DiamondLightSource/workflows/commit/d497e7108a81c9590d0882a89658aa0096e9637c))
- **frontend:** fix CORS issue running frontend locally with keycloak-js ([93fc38e](https://github.com/DiamondLightSource/workflows/commit/93fc38e5480cfae11f1d4f0a8b067803ff6a29aa))

## [0.1.9](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.8...relay-workflows-lib@v0.1.9) (2026-07-13)

### Bug Fixes

- **dashboard:** fix dead-code elimination bug breaking USE_AUTH_GATEWAY flag ([8df18af](https://github.com/DiamondLightSource/workflows/commit/8df18af9292e8cc6afc763f425d7e3e3fcdd1b36))

## [0.1.8](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.7...relay-workflows-lib@v0.1.8) (2026-07-09)

### Features

- **frontend:** add feature flag for dashboard to connect via auth-gateway ([79cfa5d](https://github.com/DiamondLightSource/workflows/commit/79cfa5d81be71932c5e36b23bc7c1ac48b63b74f))
- **graph-proxy:** add workflowById field ([e761aea](https://github.com/DiamondLightSource/workflows/commit/e761aea32e03041c180d9a6ee5a2adcc835364b7))

### Bug Fixes

- **frontend:** move SubmittedMessagesList to relay-workflows-lib ([9ee038b](https://github.com/DiamondLightSource/workflows/commit/9ee038b7c87c3d6f9b4a55f779a452e09468e588))

### Reverts

- bump the minor group across 1 directory with 23 updates ([6236a65](https://github.com/DiamondLightSource/workflows/commit/6236a6525b9661df22d2baf80fae154ad51aec31))

## [0.1.7](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.6...relay-workflows-lib@v0.1.7) (2026-05-20)

### Features

- **frontend:** add repository link components ([c317cd0](https://github.com/DiamondLightSource/workflows/commit/c317cd0acf820020963b1393dc98069d8c2e2399))
- **frontend:** preserve template filter settings ([daef9f9](https://github.com/DiamondLightSource/workflows/commit/daef9f944e85c31fd80f9bb905113d7d6205ba01))

## [0.1.6](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.5...relay-workflows-lib@v0.1.6) (2026-01-09)

### Features

- **frontend:** add autocomplete to workflow template filter ([7aa8fb7](https://github.com/DiamondLightSource/workflows/commit/7aa8fb7a8496bfd06dc38d3e127f21607872e8ab))
- **frontend:** add fragments to workflows pages ([8bca25e](https://github.com/DiamondLightSource/workflows/commit/8bca25ec30998156be0cd1d2b9f1abac4689dab7))
- **frontend:** add live workflow status icon to submission message ([b03cc37](https://github.com/DiamondLightSource/workflows/commit/b03cc3709a2cceffe722f880483e2a26273bcc39))
- **frontend:** add mocking ([4e4c6e6](https://github.com/DiamondLightSource/workflows/commit/4e4c6e6e35ad9d0bca229d35d0dc33c86b87b731))
- **frontend:** add search filter to template list ([74d2ead](https://github.com/DiamondLightSource/workflows/commit/74d2ead67bad90bfcc682c5b6659d0d8e2b5d6a0))
- **frontend:** add stories for relay-workflows-lib components ([518e8db](https://github.com/DiamondLightSource/workflows/commit/518e8db7242e8e3ae4b7608017d1564370b65ac0))
- **frontend:** add subscriptions to react flow views ([d756203](https://github.com/DiamondLightSource/workflows/commit/d7562037513f423c1108e5c0d4935b940a0d7a69))
- **frontend:** add workflow error message to ui ([e3c10a8](https://github.com/DiamondLightSource/workflows/commit/e3c10a84efdd33703af969c7929767c99e19bd79))
- **frontend:** added a science group template filter ([f2aa966](https://github.com/DiamondLightSource/workflows/commit/f2aa96675bf5839b9c8b9922f01eeb7e8bc5cbd1))
- **frontend:** button to clear all tasks ([fdeee0b](https://github.com/DiamondLightSource/workflows/commit/fdeee0be04ecf7cdb82d73e92a2e85d0d622e845))
- **frontend:** button to select output tasks ([f2d220f](https://github.com/DiamondLightSource/workflows/commit/f2d220f8462031ba306c8d374125ece49cb32fa3))
- **frontend:** display creator name in workflow list ([1c7c97f](https://github.com/DiamondLightSource/workflows/commit/1c7c97fa60f5bfce52aa6377c8c25f242f7a5f4d))
- **frontend:** fill task when artifact is hovered over ([5610b2a](https://github.com/DiamondLightSource/workflows/commit/5610b2a230a76866fc8c692fc6b490448c9af13f))
- **frontend:** only have open subscriptions for active workflows ([b27c731](https://github.com/DiamondLightSource/workflows/commit/b27c7314909a4143e1d56db6a12baf4a141d7609))
- **frontend:** show input params and template in single workflow UI ([fd3bca2](https://github.com/DiamondLightSource/workflows/commit/fd3bca27f2a30c4a1f52f6783214144d5923b754))
- **frontend:** store instrumentSessionID in localStorage ([3efcfc6](https://github.com/DiamondLightSource/workflows/commit/3efcfc6e4ac734779a231ea431e5a1284cefc5bf))
- **frontend:** support autofilling parameter values from search params ([d5cae5c](https://github.com/DiamondLightSource/workflows/commit/d5cae5c60856456928db2111daa4a880ef9f37b4))
- **frontend:** sync selected tasks between components ([e78347f](https://github.com/DiamondLightSource/workflows/commit/e78347f668021bae04035d5af7588f17d4748184))
- **frontend:** use fragments for Template pages ([3ce12b7](https://github.com/DiamondLightSource/workflows/commit/3ce12b7f4708f310b5bed7883a93c0be123597d2))

### Bug Fixes

- **frontend:** added graphql errorboundaries to retry any failed queries ([a182bd6](https://github.com/DiamondLightSource/workflows/commit/a182bd6d20ba87cd962f05bcc64984495553e517))
- **frontend:** fix bugs caused by tasks with the same name ([a8c39f5](https://github.com/DiamondLightSource/workflows/commit/a8c39f572aa6168b1bbbe8ee29d933bda03f1475))
- **frontend:** improve accessibility of UI ([d25c8a0](https://github.com/DiamondLightSource/workflows/commit/d25c8a0a7f5d20a8bca8f0da144c995f847d3293))
- **frontend:** move graphql consts out of component files ([f3e1fb5](https://github.com/DiamondLightSource/workflows/commit/f3e1fb567e3c814ea3b969e203c09f57b6adbff6))
- **frontend:** nodejs namespace typing ([66542d5](https://github.com/DiamondLightSource/workflows/commit/66542d5244fb832138d0c5807206f84effeecf34))
- **frontend:** prevent pagination limit label clashing & remove extra tooltip title ([efdc080](https://github.com/DiamondLightSource/workflows/commit/efdc0802ab01e9d9ee65c304892cdf1a29c0bc8b))
- **frontend:** remove unused fragment ([2ba60c3](https://github.com/DiamondLightSource/workflows/commit/2ba60c397c64834f7d0d6cec5b4d300287e87c51))
- **frontend:** remove unused util functions ([e7e7df3](https://github.com/DiamondLightSource/workflows/commit/e7e7df38b2325d33f701435a4f6cb78f0a7c910d))
- **relay-workflows-lib:** fix live update bug ([4cc3b83](https://github.com/DiamondLightSource/workflows/commit/4cc3b83447ff59197ff4b356d4855f355da62b2b))

## [0.1.5](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.4...relay-workflows-lib@v0.1.5) (2025-07-22)

### Bug Fixes

- **relay-workflows-lib:** fix task click behaviour in workflows search page ([5f78f6f](https://github.com/DiamondLightSource/workflows/commit/5f78f6feac7b3465720f9276d6653cc5ea3840ef))

## [0.1.4](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.3...relay-workflows-lib@v0.1.4) (2025-07-16)

### Features

- **frontend:** add workflows live update switch ([eab7124](https://github.com/DiamondLightSource/workflows/commit/eab712461f5e260800000f0ee8dfacc643192ec1))
- **frontend:** ctrl click to select multiple tasks ([242d322](https://github.com/DiamondLightSource/workflows/commit/242d322f644bf9c897d13d7ca403cb7b788962ba))
- **frontend:** display all artifacts when no task selected ([354da73](https://github.com/DiamondLightSource/workflows/commit/354da7339c7fe4666bc35d4a494ea6532e1f097d))
- **frontend:** poll workflow names every 5 seconds ([11842a7](https://github.com/DiamondLightSource/workflows/commit/11842a738415f929e38f7a20b53061c18e30bd37))
- **frontend:** show repo for template list and form ([d9aadab](https://github.com/DiamondLightSource/workflows/commit/d9aadabf2b063482e5d897c954b09497550d6c14))
- **frontend:** store multiple tasks in url ([eddc779](https://github.com/DiamondLightSource/workflows/commit/eddc7799fe88a68f988fe539448e2c96c248a60b))
- **frontend:** use query parameters for selected tasks ([4f5c4e9](https://github.com/DiamondLightSource/workflows/commit/4f5c4e9d8cc29b00d06a2845fba8433dddd8f8ea))

### Bug Fixes

- **frontend:** fix task highlighting with breadcrumbs ([2077128](https://github.com/DiamondLightSource/workflows/commit/2077128aacea2587f4087876830627f5cdfbc28f))
- **frontend:** persist tasks flow viewport & add reset button ([c6260b2](https://github.com/DiamondLightSource/workflows/commit/c6260b2a73410b8e12e578470b91087a1c2a80ba))

## [0.1.3](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.2...relay-workflows-lib@v0.1.3) (2025-06-12)

### Features

- **frontend:** add client-side pagination to templates list ([c7b9c6c](https://github.com/DiamondLightSource/workflows/commit/c7b9c6c7d791ec225a744e9c09b5bfcdf27b3e2b))
- **frontend:** add link to single workflow from accordion ([967cf32](https://github.com/DiamondLightSource/workflows/commit/967cf32a933e5166fb6eaf623618e13f9c050698))
- **frontend:** add rerun template from submitted workflow ([bfed855](https://github.com/DiamondLightSource/workflows/commit/bfed8555dac852e6386d6b0ad5c08b043c4faebd))
- **frontend:** report errors/success on template submission ([22c3f09](https://github.com/DiamondLightSource/workflows/commit/22c3f09c78cecb4e0d28d107360e4ff40b6c1532))
- **workflows-lib:** exclude root DAG from flow ([ad68b83](https://github.com/DiamondLightSource/workflows/commit/ad68b832b9c91b0a2ac69bce1fdd54bdf7f7306e))
- **workflows-lib:** filter by creator ([833d61c](https://github.com/DiamondLightSource/workflows/commit/833d61c7ec5bf83dfcd8ed6eb68f391b1862a4b1))

### Bug Fixes

- **frontend:** add ErrorBoundary fallback for retrigger ([68ee397](https://github.com/DiamondLightSource/workflows/commit/68ee397ea64c7e8dcef691879c9292b3955345e1))
- **frontend:** return all templates without limit ([363840d](https://github.com/DiamondLightSource/workflows/commit/363840da45b3ed870b0c727ed110229932854fcf))

## [0.1.2](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.1...relay-workflows-lib@v0.1.2) (2025-05-19)

### Features

- **dashboard:** created templates page ([784530f](https://github.com/DiamondLightSource/workflows/commit/784530fe3c6112fb9cbc5d964db60b14eb16303f))
- **dashboard:** highlight active task ([ba486ea](https://github.com/DiamondLightSource/workflows/commit/ba486eabbd3ab789972c9ed74b969fc461cbd986))
- **dashboard:** set number of workflows to list ([24b8109](https://github.com/DiamondLightSource/workflows/commit/24b8109180f0eae68d4bad85826371cbc71dfb0c))
- **frontend:** add workflow submission page ([d97f0ce](https://github.com/DiamondLightSource/workflows/commit/d97f0ced22a94471e86078434db8ebeb4580abfb))
- **frontend:** make frontend UI more responsive to screen size ([552b75c](https://github.com/DiamondLightSource/workflows/commit/552b75c60c1f4d90bbda39623a0a4d0300dd7a0a))

### Bug Fixes

- **dashboard:** changed file name to workflowfragment ([c47b37b](https://github.com/DiamondLightSource/workflows/commit/c47b37b92e82ef0bdd6059f60d325603306be9e7))
- **dashboard:** reduce height of expanded workflows accordian ([36024f1](https://github.com/DiamondLightSource/workflows/commit/36024f18db71da75ddf7b40d8f9988675f116863))
- **dashboard:** remove unused component ([cbd444c](https://github.com/DiamondLightSource/workflows/commit/cbd444cd871aaa9570d345c2fe2d5d2894e44cbb))

## [0.1.1](https://github.com/DiamondLightSource/workflows/compare/relay-workflows-lib@v0.1.0...relay-workflows-lib@v0.1.1) (2025-04-14)

### Features

- **dashboard:** add dynamic routes for workflows task info ([ab3cac8](https://github.com/DiamondLightSource/workflows/commit/ab3cac86c92701ce9401cfb6e9906b4747ec586c))
