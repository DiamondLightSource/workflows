# Changelog

## [0.5.1](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.5.0...graph-proxy@v0.5.1) (2026-12-11)


### Features

* **graph-proxy:** add workflow sorting with pagination support ([99bbf0d](https://github.com/DiamondLightSource/workflows/commit/99bbf0d9c65259c6d9cd84bc483eefbfa7cfa637))

## [0.5.0](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.4.1...graph-proxy@v0.5.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* **graph-proxy:** validate value count for label filter operations
* **graph-proxy:** rename label selector input

### Features

* **graph-proxy:** add creator subj to triggers as label ([17057b5](https://github.com/DiamondLightSource/workflows/commit/17057b571b994168bf29f8b58a17e51fe56d8c08))
* **graph-proxy:** add input and payload types for WorkflowTrigger mutations ([d781569](https://github.com/DiamondLightSource/workflows/commit/d781569a084adaf1853adb1d449df0cc4df9a22d))
* **graph-proxy:** align trigger query API with supergraph ([c0c4ecb](https://github.com/DiamondLightSource/workflows/commit/c0c4ecb797edf2e4a6a1c26fa7abf4b2d534ec1c))
* **graph-proxy:** rename label selector input ([dc1be53](https://github.com/DiamondLightSource/workflows/commit/dc1be53a7579559013eec2acaed35054e050d4a1))
* **graph-proxy:** validate value count for label filter operations ([341b7a2](https://github.com/DiamondLightSource/workflows/commit/341b7a2c405b455c8f88576637c6db09a3f7b074))

## [0.4.1](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.4.0...graph-proxy@v0.4.1) (2026-10-29)


### Features

* **graph-proxy:** add expiry querying ([25a2793](https://github.com/DiamondLightSource/workflows/commit/25a2793ab169f78f7e3722e04722d9e652e9ddf7))
* **graph-proxy:** print workflow template on trigger on query ([c30427b](https://github.com/DiamondLightSource/workflows/commit/c30427b34edc1702393f4c42f0a111c20df77de7))

## [0.4.0](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.3.0...graph-proxy@v0.4.0) (2026-10-21)


### ⚠ BREAKING CHANGES

* **graph-proxy:** change type of visit argument to Visit object

### Features

* **graph-proxy:** add creator field to trigger query ([9ed919c](https://github.com/DiamondLightSource/workflows/commit/9ed919c234835936e1cd250c69aa2577947dd834))
* **graph-proxy:** add function to generate more complex tokens ([931dc95](https://github.com/DiamondLightSource/workflows/commit/931dc95523c7376006dd8229a06d2093440d8d2c))
* **graph-proxy:** add mutations to delete and toggle triggers ([02b81d9](https://github.com/DiamondLightSource/workflows/commit/02b81d988f85d6e67ff775fd832cf078069f21b6))
* **graph-proxy:** add queries to get live triggers ([460b6ad](https://github.com/DiamondLightSource/workflows/commit/460b6ad5f9d4f28f12096b904054c923d37af92e))
* **graph-proxy:** add sessionspaces preparation gate ([93eb11a](https://github.com/DiamondLightSource/workflows/commit/93eb11a10d86220b1ace22b5f5808c926df7b06f))
* **graph-proxy:** add stop workflows mutation ([8007527](https://github.com/DiamondLightSource/workflows/commit/80075272c149a7d388d4d335e0e1c4ed7a63fe9b))
* **graph-proxy:** add trigger namespace querying ([a45df28](https://github.com/DiamondLightSource/workflows/commit/a45df288858bb0cadf5669959e6a950af339b61d))
* **graph-proxy:** add workflow submitted time filtering ([c920a68](https://github.com/DiamondLightSource/workflows/commit/c920a68fd20e0f9821605a02bd1a2ec912bd6565))
* **graph-proxy:** add yaml submission to the graph ([5d7df02](https://github.com/DiamondLightSource/workflows/commit/5d7df0283c577071d162be8c49ff7f6c88443b27))
* **graph-proxy:** added function to strip directives and remmoved extra comments ([07cb0f1](https://github.com/DiamondLightSource/workflows/commit/07cb0f1dd4c54cb7ff8d6eb20aeece158c98acc0))
* **graph-proxy:** allow toggle for graph to be federated or not ([ba1eaa2](https://github.com/DiamondLightSource/workflows/commit/ba1eaa27144d58ca3b3464f316b5b2a90df774d8))
* **graph-proxy:** get active task logs from Argo ([1a565f6](https://github.com/DiamondLightSource/workflows/commit/1a565f6c609ac82f32a1a17a98dda487a2101b2c))
* **graph-proxy:** make enabled field queryable for triggers ([53e431c](https://github.com/DiamondLightSource/workflows/commit/53e431cd6f72d07159a562fa02ffc4b764319e31))
* **graph-proxy:** make events-namespaced triggers deleteable ([2756737](https://github.com/DiamondLightSource/workflows/commit/2756737e7ef0f2b037ca0370f2556e4f3282385f))
* **graph-proxy:** remove posix uid check for trigger query ([bcbf1bb](https://github.com/DiamondLightSource/workflows/commit/bcbf1bb54454381ff83136e3e23e0be37f8f43ff))
* **graphql:** add workflow submission time filtering ([21fe459](https://github.com/DiamondLightSource/workflows/commit/21fe4598c5a8f3ece76f9d904e43dc03b46d3331))
* parameter filtering ([b3456b4](https://github.com/DiamondLightSource/workflows/commit/b3456b43be176a3ae9f9560fcb9e00c56c420d7c))
* **searchable workflows:** add workflow annotation filtering ([83b7bb7](https://github.com/DiamondLightSource/workflows/commit/83b7bb788fe5fff822c2a6b35b1012a9216cf98b))


### Bug Fixes

* add missing documentation for GraphQL filter types ([caad783](https://github.com/DiamondLightSource/workflows/commit/caad78309adcf2393fe0f7593c19ca8c4c26d40c))
* correctly determine hasNextPage for parameter filtered workflows ([de0dc5d](https://github.com/DiamondLightSource/workflows/commit/de0dc5da057737d4c5f1061d712fab979f808096))
* correctly determine hasNextPage for parameter filtered workflows ([75289be](https://github.com/DiamondLightSource/workflows/commit/75289be8308651b1f615211e3fc9ca171a4635ae))
* did the changes required in the PR ([5ac2404](https://github.com/DiamondLightSource/workflows/commit/5ac2404f2d17255a8928b2c196635853be2e4596))
* **graph-proxy:** add empty artifacts vector as argument ([064ff2d](https://github.com/DiamondLightSource/workflows/commit/064ff2d4e9eba90050a30bbf8b17d7e64b1e7bfb))
* **graph-proxy:** add submission test when prepare fails ([198b696](https://github.com/DiamondLightSource/workflows/commit/198b696cf85c38f75f8a9881a74e897cbb3e54e2))
* **graph-proxy:** change type of visit argument to Visit object ([9797cbf](https://github.com/DiamondLightSource/workflows/commit/9797cbfd02df9ff3a27ede7871e6ff68a60e8361))
* **graph-proxy:** make Trigger templateRef optional ([8a6da40](https://github.com/DiamondLightSource/workflows/commit/8a6da40cafd6acd0d3dcdaa7d172f4d0f282cf6b))
* **graph-proxy:** pin CI swagger.json to deployed version of Argo Workflows & fix graph build error ([c47f197](https://github.com/DiamondLightSource/workflows/commit/c47f197b089aa5c28dce0d1f1e9302b7d61319a8))
* **graph-proxy:** skip test namespaces from automated namespaces provisioning ([714f79d](https://github.com/DiamondLightSource/workflows/commit/714f79dd588bab317730f5b460d73a58b88facad))
* **graph-proxy:** tidy stop workflow error messages ([931dc95](https://github.com/DiamondLightSource/workflows/commit/931dc95523c7376006dd8229a06d2093440d8d2c))
* **graph-proxy:** update for Argo workflow submit API changes ([622da4d](https://github.com/DiamondLightSource/workflows/commit/622da4d8f6ccdfd95b9bb16547c5c1a25f90d513))
* **grpah-proxy:** update devcontainer config with sessinspaces api ([59df8df](https://github.com/DiamondLightSource/workflows/commit/59df8dfe38320bf38097cf99c9786c64e9a9ab91))
* missing newline at end of file ([c920a68](https://github.com/DiamondLightSource/workflows/commit/c920a68fd20e0f9821605a02bd1a2ec912bd6565))
* msg for tasks without a log ([885ae85](https://github.com/DiamondLightSource/workflows/commit/885ae858920603be9868fe6808765de5d2fa86e0))
* the label filter working as expected ([fed6569](https://github.com/DiamondLightSource/workflows/commit/fed65695010a2738fa0dfec3756b21aa016fb764))
* use singular labelSelector for Argo workflow queries ([b3e9ba0](https://github.com/DiamondLightSource/workflows/commit/b3e9ba07e1d137adc84fb88b7ef5c30aeecec3ab))
* workflow list pagination ([acc11fc](https://github.com/DiamondLightSource/workflows/commit/acc11fcfd6e70f65ac29606ef9f9af1c6b0f1ea7))
* **workflows:** remove redundant dead code allowance ([5723846](https://github.com/DiamondLightSource/workflows/commit/5723846cfcc7dc907dd1c337fe65dddf06cb9879))
* **workflows:** use larger argo page size for client-side filtering ([60ac89a](https://github.com/DiamondLightSource/workflows/commit/60ac89a97cef5f583fb18a89a0826fe5a9ced1df))

## [0.3.0](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.2.4...graph-proxy@v0.3.0) (2026-09-30)


### ⚠ BREAKING CHANGES

* **graph-proxy:** change type of visit argument to Visit object

### Features

* **auth-gateway:** enable auth-gateway support for dashboard ([f227b36](https://github.com/DiamondLightSource/workflows/commit/f227b366bfee45eb77949ad104c43df26fc49144))
* **graph-proxy:** add creator field to trigger query ([9ed919c](https://github.com/DiamondLightSource/workflows/commit/9ed919c234835936e1cd250c69aa2577947dd834))
* **graph-proxy:** add function to generate more complex tokens ([931dc95](https://github.com/DiamondLightSource/workflows/commit/931dc95523c7376006dd8229a06d2093440d8d2c))
* **graph-proxy:** add mutation to create Triggers ([2326c49](https://github.com/DiamondLightSource/workflows/commit/2326c4911315b3c6b60a538f6c1fd51412db487c))
* **graph-proxy:** add mutations to delete and toggle triggers ([02b81d9](https://github.com/DiamondLightSource/workflows/commit/02b81d988f85d6e67ff775fd832cf078069f21b6))
* **graph-proxy:** add queries to get live triggers ([460b6ad](https://github.com/DiamondLightSource/workflows/commit/460b6ad5f9d4f28f12096b904054c923d37af92e))
* **graph-proxy:** add sessionspaces preparation gate ([93eb11a](https://github.com/DiamondLightSource/workflows/commit/93eb11a10d86220b1ace22b5f5808c926df7b06f))
* **graph-proxy:** add stop workflows mutation ([8007527](https://github.com/DiamondLightSource/workflows/commit/80075272c149a7d388d4d335e0e1c4ed7a63fe9b))
* **graph-proxy:** add workflowById field ([e761aea](https://github.com/DiamondLightSource/workflows/commit/e761aea32e03041c180d9a6ee5a2adcc835364b7))
* **graph-proxy:** add yaml submission to the graph ([5d7df02](https://github.com/DiamondLightSource/workflows/commit/5d7df0283c577071d162be8c49ff7f6c88443b27))
* **graph-proxy:** added function to strip directives and remmoved extra comments ([07cb0f1](https://github.com/DiamondLightSource/workflows/commit/07cb0f1dd4c54cb7ff8d6eb20aeece158c98acc0))
* **graph-proxy:** allow toggle for graph to be federated or not ([ba1eaa2](https://github.com/DiamondLightSource/workflows/commit/ba1eaa27144d58ca3b3464f316b5b2a90df774d8))
* **graph-proxy:** attach creator posixuid to trigger ([3a29c88](https://github.com/DiamondLightSource/workflows/commit/3a29c88ad18af72d396149b2b5279e673d6f3c04))
* **graph-proxy:** get active task logs from Argo ([1a565f6](https://github.com/DiamondLightSource/workflows/commit/1a565f6c609ac82f32a1a17a98dda487a2101b2c))
* **graph-proxy:** make enabled field queryable for triggers ([53e431c](https://github.com/DiamondLightSource/workflows/commit/53e431cd6f72d07159a562fa02ffc4b764319e31))
* **graph-proxy:** make events-namespaced triggers deleteable ([2756737](https://github.com/DiamondLightSource/workflows/commit/2756737e7ef0f2b037ca0370f2556e4f3282385f))
* **graph-proxy:** remove posix uid check for trigger query ([bcbf1bb](https://github.com/DiamondLightSource/workflows/commit/bcbf1bb54454381ff83136e3e23e0be37f8f43ff))
* parameter filtering ([b3456b4](https://github.com/DiamondLightSource/workflows/commit/b3456b43be176a3ae9f9560fcb9e00c56c420d7c))


### Bug Fixes

* add missing documentation for GraphQL filter types ([caad783](https://github.com/DiamondLightSource/workflows/commit/caad78309adcf2393fe0f7593c19ca8c4c26d40c))
* correctly determine hasNextPage for parameter filtered workflows ([de0dc5d](https://github.com/DiamondLightSource/workflows/commit/de0dc5da057737d4c5f1061d712fab979f808096))
* correctly determine hasNextPage for parameter filtered workflows ([75289be](https://github.com/DiamondLightSource/workflows/commit/75289be8308651b1f615211e3fc9ca171a4635ae))
* did the changes required in the PR ([5ac2404](https://github.com/DiamondLightSource/workflows/commit/5ac2404f2d17255a8928b2c196635853be2e4596))
* **graph-proxy:** add submission test when prepare fails ([198b696](https://github.com/DiamondLightSource/workflows/commit/198b696cf85c38f75f8a9881a74e897cbb3e54e2))
* **graph-proxy:** change type of visit argument to Visit object ([9797cbf](https://github.com/DiamondLightSource/workflows/commit/9797cbfd02df9ff3a27ede7871e6ff68a60e8361))
* **graph-proxy:** make Trigger templateRef optional ([8a6da40](https://github.com/DiamondLightSource/workflows/commit/8a6da40cafd6acd0d3dcdaa7d172f4d0f282cf6b))
* **graph-proxy:** pin CI swagger.json to deployed version of Argo Workflows & fix graph build error ([c47f197](https://github.com/DiamondLightSource/workflows/commit/c47f197b089aa5c28dce0d1f1e9302b7d61319a8))
* **graph-proxy:** skip test namespaces from automated namespaces provisioning ([714f79d](https://github.com/DiamondLightSource/workflows/commit/714f79dd588bab317730f5b460d73a58b88facad))
* **graph-proxy:** subscriptions enforces authentication with AuthGuard ([a17a16f](https://github.com/DiamondLightSource/workflows/commit/a17a16f894b53fce6392c39d7d68c34cae4cc5c3))
* **graph-proxy:** tidy stop workflow error messages ([931dc95](https://github.com/DiamondLightSource/workflows/commit/931dc95523c7376006dd8229a06d2093440d8d2c))
* **graph-proxy:** update for Argo workflow submit API changes ([622da4d](https://github.com/DiamondLightSource/workflows/commit/622da4d8f6ccdfd95b9bb16547c5c1a25f90d513))
* **grpah-proxy:** update devcontainer config with sessinspaces api ([59df8df](https://github.com/DiamondLightSource/workflows/commit/59df8dfe38320bf38097cf99c9786c64e9a9ab91))
* msg for tasks without a log ([885ae85](https://github.com/DiamondLightSource/workflows/commit/885ae858920603be9868fe6808765de5d2fa86e0))
* the label filter working as expected ([fed6569](https://github.com/DiamondLightSource/workflows/commit/fed65695010a2738fa0dfec3756b21aa016fb764))
* use singular labelSelector for Argo workflow queries ([b3e9ba0](https://github.com/DiamondLightSource/workflows/commit/b3e9ba07e1d137adc84fb88b7ef5c30aeecec3ab))
* workflow list pagination ([acc11fc](https://github.com/DiamondLightSource/workflows/commit/acc11fcfd6e70f65ac29606ef9f9af1c6b0f1ea7))

## [0.2.4](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.2.3...graph-proxy@v0.2.4) (2026-09-30)


### Features

* **graph-proxy:** add function to generate more complex tokens ([931dc95](https://github.com/DiamondLightSource/workflows/commit/931dc95523c7376006dd8229a06d2093440d8d2c))
* **graph-proxy:** add sessionspaces preparation gate ([93eb11a](https://github.com/DiamondLightSource/workflows/commit/93eb11a10d86220b1ace22b5f5808c926df7b06f))
* **graph-proxy:** add stop workflows mutation ([8007527](https://github.com/DiamondLightSource/workflows/commit/80075272c149a7d388d4d335e0e1c4ed7a63fe9b))


### Bug Fixes

* **graph-proxy:** add submission test when prepare fails ([198b696](https://github.com/DiamondLightSource/workflows/commit/198b696cf85c38f75f8a9881a74e897cbb3e54e2))
* **graph-proxy:** skip test namespaces from automated namespaces provisioning ([714f79d](https://github.com/DiamondLightSource/workflows/commit/714f79dd588bab317730f5b460d73a58b88facad))
* **graph-proxy:** tidy stop workflow error messages ([931dc95](https://github.com/DiamondLightSource/workflows/commit/931dc95523c7376006dd8229a06d2093440d8d2c))
* **grpah-proxy:** update devcontainer config with sessinspaces api ([59df8df](https://github.com/DiamondLightSource/workflows/commit/59df8dfe38320bf38097cf99c9786c64e9a9ab91))

## [0.2.3](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.2.2...graph-proxy@v0.2.3) (2026-09-22)


### Features

* **graph-proxy:** add creator field to trigger query ([9ed919c](https://github.com/DiamondLightSource/workflows/commit/9ed919c234835936e1cd250c69aa2577947dd834))
* **graph-proxy:** make events-namespaced triggers deleteable ([2756737](https://github.com/DiamondLightSource/workflows/commit/2756737e7ef0f2b037ca0370f2556e4f3282385f))
* **graph-proxy:** remove posix uid check for trigger query ([bcbf1bb](https://github.com/DiamondLightSource/workflows/commit/bcbf1bb54454381ff83136e3e23e0be37f8f43ff))


### Bug Fixes

* msg for tasks without a log ([885ae85](https://github.com/DiamondLightSource/workflows/commit/885ae858920603be9868fe6808765de5d2fa86e0))

## [0.2.2](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.2.1...graph-proxy@v0.2.2) (2026-09-14)


### Features

* **graph-proxy:** make enabled field queryable for triggers ([53e431c](https://github.com/DiamondLightSource/workflows/commit/53e431cd6f72d07159a562fa02ffc4b764319e31))
* parameter filtering ([b3456b4](https://github.com/DiamondLightSource/workflows/commit/b3456b43be176a3ae9f9560fcb9e00c56c420d7c))


### Bug Fixes

* correctly determine hasNextPage for parameter filtered workflows ([de0dc5d](https://github.com/DiamondLightSource/workflows/commit/de0dc5da057737d4c5f1061d712fab979f808096))
* correctly determine hasNextPage for parameter filtered workflows ([75289be](https://github.com/DiamondLightSource/workflows/commit/75289be8308651b1f615211e3fc9ca171a4635ae))
* workflow list pagination ([acc11fc](https://github.com/DiamondLightSource/workflows/commit/acc11fcfd6e70f65ac29606ef9f9af1c6b0f1ea7))

## [0.2.1](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.2.0...graph-proxy@v0.2.1) (2026-09-07)


### Features

* **graph-proxy:** get active task logs from Argo ([1a565f6](https://github.com/DiamondLightSource/workflows/commit/1a565f6c609ac82f32a1a17a98dda487a2101b2c))

## [0.2.0](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.21...graph-proxy@v0.2.0) (2026-08-27)


### ⚠ BREAKING CHANGES

* **graph-proxy:** change type of visit argument to Visit object

### Features

* **graph-proxy:** add mutations to delete and toggle triggers ([02b81d9](https://github.com/DiamondLightSource/workflows/commit/02b81d988f85d6e67ff775fd832cf078069f21b6))
* **graph-proxy:** added function to strip directives and remmoved extra comments ([07cb0f1](https://github.com/DiamondLightSource/workflows/commit/07cb0f1dd4c54cb7ff8d6eb20aeece158c98acc0))
* **graph-proxy:** allow toggle for graph to be federated or not ([ba1eaa2](https://github.com/DiamondLightSource/workflows/commit/ba1eaa27144d58ca3b3464f316b5b2a90df774d8))


### Bug Fixes

* **graph-proxy:** change type of visit argument to Visit object ([9797cbf](https://github.com/DiamondLightSource/workflows/commit/9797cbfd02df9ff3a27ede7871e6ff68a60e8361))

## [0.1.21](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.20...graph-proxy@v0.1.21) (2026-07-27)


### Features

* **graph-proxy:** add queries to get live triggers ([460b6ad](https://github.com/DiamondLightSource/workflows/commit/460b6ad5f9d4f28f12096b904054c923d37af92e))
* **graph-proxy:** add yaml submission to the graph ([5d7df02](https://github.com/DiamondLightSource/workflows/commit/5d7df0283c577071d162be8c49ff7f6c88443b27))


### Bug Fixes

* add missing documentation for GraphQL filter types ([caad783](https://github.com/DiamondLightSource/workflows/commit/caad78309adcf2393fe0f7593c19ca8c4c26d40c))
* did the changes required in the PR ([5ac2404](https://github.com/DiamondLightSource/workflows/commit/5ac2404f2d17255a8928b2c196635853be2e4596))
* **graph-proxy:** make Trigger templateRef optional ([8a6da40](https://github.com/DiamondLightSource/workflows/commit/8a6da40cafd6acd0d3dcdaa7d172f4d0f282cf6b))
* **graph-proxy:** pin CI swagger.json to deployed version of Argo Workflows & fix graph build error ([c47f197](https://github.com/DiamondLightSource/workflows/commit/c47f197b089aa5c28dce0d1f1e9302b7d61319a8))
* **graph-proxy:** update for Argo workflow submit API changes ([622da4d](https://github.com/DiamondLightSource/workflows/commit/622da4d8f6ccdfd95b9bb16547c5c1a25f90d513))
* the label filter working as expected ([fed6569](https://github.com/DiamondLightSource/workflows/commit/fed65695010a2738fa0dfec3756b21aa016fb764))
* use singular labelSelector for Argo workflow queries ([b3e9ba0](https://github.com/DiamondLightSource/workflows/commit/b3e9ba07e1d137adc84fb88b7ef5c30aeecec3ab))

## [0.1.20](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.19...graph-proxy@v0.1.20) (2026-07-09)


### Features

* **auth-gateway:** enable auth-gateway support for dashboard ([f227b36](https://github.com/DiamondLightSource/workflows/commit/f227b366bfee45eb77949ad104c43df26fc49144))
* **graph-proxy:** add mutation to create Triggers ([2326c49](https://github.com/DiamondLightSource/workflows/commit/2326c4911315b3c6b60a538f6c1fd51412db487c))
* **graph-proxy:** add workflowById field ([e761aea](https://github.com/DiamondLightSource/workflows/commit/e761aea32e03041c180d9a6ee5a2adcc835364b7))
* **graph-proxy:** attach creator posixuid to trigger ([3a29c88](https://github.com/DiamondLightSource/workflows/commit/3a29c88ad18af72d396149b2b5279e673d6f3c04))

## [0.1.19](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.18...graph-proxy@v0.1.19) (2026-06-09)


### Bug Fixes

* **backend:** docstrings for graph-proxy and auth-core ([300d147](https://github.com/DiamondLightSource/workflows/commit/300d147a789aef3614261e1327e6ef82ab9e3f1c))
* **backend:** remove duplicates in toml files ([1386df6](https://github.com/DiamondLightSource/workflows/commit/1386df69ad8bf62854e7a8bab30f03fa0e87024c))
* **backend:** updated backend dependencies ([e124b23](https://github.com/DiamondLightSource/workflows/commit/e124b23ef1fe9322dce880d8efa3d9bb3b212437))
* **graph-proxy:** subscriptions enforces authentication with AuthGuard ([a17a16f](https://github.com/DiamondLightSource/workflows/commit/a17a16f894b53fce6392c39d7d68c34cae4cc5c3))

## [0.1.18](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.17...graph-proxy@v0.1.18) (2026-04-28)


### Features

* graph-proxy requires authn for all querys/mutations ([ef8c5ea](https://github.com/DiamondLightSource/workflows/commit/ef8c5ea7d2b69cd789f518492c6ec106c3e6a002))


### Bug Fixes

* **graph-proxy:** stop casting of workflow parameters to strings ([3f9ddbd](https://github.com/DiamondLightSource/workflows/commit/3f9ddbd32f9d2d9e0fe56ab64e4a8e0b99c18e9a))

## [0.1.17](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.16...graph-proxy@v0.1.17) (2026-02-16)


### Features

* **graph-proxy:** implement no-op metrics provider for easier unit tests ([2d9c4c0](https://github.com/DiamondLightSource/workflows/commit/2d9c4c0bdf548ade795d8f16fedf465498f39fb5))


### Bug Fixes

* **graph-proxy:** subscriptions take auth token from http header for oauth2-proxy compatibility ([190a6de](https://github.com/DiamondLightSource/workflows/commit/190a6de02da55126d544212e726c90e6de23c703))

## [0.1.16](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.15...graph-proxy@v0.1.16) (2026-02-11)


### Features

* **graph-proxy:** add counter for errors in query and mutation ([694f8ec](https://github.com/DiamondLightSource/workflows/commit/694f8ec02f7aa1bd4e97dbde9346b981cd8a6ea6))
* **graph-proxy:** return error for unauthorized queries ([f05b2c5](https://github.com/DiamondLightSource/workflows/commit/f05b2c5121c5e1c10938b78b8667953a2bc22838))
* **grapy-proxy:** query metrics ([b4c0d7b](https://github.com/DiamondLightSource/workflows/commit/b4c0d7bb7343aa449939d4499536065f89271ccb))
* **grapy-proxy:** request duration as metrics ([38c0cb9](https://github.com/DiamondLightSource/workflows/commit/38c0cb94b7f929f905ca043b6ca43ce118c31058))


### Bug Fixes

* **graph-proxy:** failing CI due to missing docstring ([5788a70](https://github.com/DiamondLightSource/workflows/commit/5788a70b77f56ab892e926993274e5c34ef15f47))

## [0.1.15](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.14...graph-proxy@v0.1.15) (2026-01-16)


### Bug Fixes

* **graph-proxy:** handle null query results ([de77503](https://github.com/DiamondLightSource/workflows/commit/de7750388f56a3ad6f59e8a84125074d95cdf15b))

## [0.1.14](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.13...graph-proxy@v0.1.14) (2026-01-07)


### Features

* **graph-proxy:** add template url fields to graph ([9fc3f6d](https://github.com/DiamondLightSource/workflows/commit/9fc3f6de81e24f52a82c966543cd7c4496e56dea))

## [0.1.13](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.12...graph-proxy@v0.1.13) (2025-11-20)


### Features

* **graph-proxy:** implement Node on Workflow for refetchable fragments ([6fa7e14](https://github.com/DiamondLightSource/workflows/commit/6fa7e141eaf6136a8ec1745024d07f39a7625d65))

## [0.1.12](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.11...graph-proxy@v0.1.12) (2025-10-08)


### Features

* **auth-daemon:** router and CLI configuration ([73d0a78](https://github.com/DiamondLightSource/workflows/commit/73d0a78efbcea8f1054e5969f8c8a01341334a9b))
* **graph-proxy:** add logs subscription ([7824edd](https://github.com/DiamondLightSource/workflows/commit/7824edd4446c12a8b0829e7c60cf0a0e1953bf5f))
* **graph-proxy:** add workflow creator to graph ([218bd82](https://github.com/DiamondLightSource/workflows/commit/218bd82c2b66ff819b962fe2cef3e37cf5e7ede4))

## [0.1.11](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.10...graph-proxy@v0.1.11) (2025-09-15)


### Features

* **graph-proxy:** error message for an individual workflow steps ([1f10d3c](https://github.com/DiamondLightSource/workflows/commit/1f10d3cb5e3ef0cb2f36b96b6c5b94c04628a292))

## [0.1.10](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.9...graph-proxy@v0.1.10) (2025-09-08)


### Features

* **graph-proxy:** distinguish between query types in metrics ([37b8701](https://github.com/DiamondLightSource/workflows/commit/37b87012dded37db133472fa1756ff910e16f08e))
* **graph-proxy:** update science-group filter semantics ([237b1aa](https://github.com/DiamondLightSource/workflows/commit/237b1aa47c93b724ee3fa5f1724ea365fb350605))


### Bug Fixes

* exhaustive science group list ([232a055](https://github.com/DiamondLightSource/workflows/commit/232a05582ea1ffa05304f0db94f8e056e5a25e5b))
* **graph-proxy:** fix base prefix path parsing in dev env ([9cb9896](https://github.com/DiamondLightSource/workflows/commit/9cb989693889e4776d3e994cda524fffa08148ed))

## [0.1.9](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.8...graph-proxy@v0.1.9) (2025-08-14)


### Features

* **graph-proxy:** add template to the workflow filter schema ([50a0a6e](https://github.com/DiamondLightSource/workflows/commit/50a0a6e22c55b68c9da4b0d1e5d44ab9ead2197e))
* **graph-proxy:** proof-of-concept total request counter ([735e12a](https://github.com/DiamondLightSource/workflows/commit/735e12a432cd0d681fcf1b83431d716e84126fd3))


### Bug Fixes

* **graph-proxy:** fix lifetime issue ([3a0dabc](https://github.com/DiamondLightSource/workflows/commit/3a0dabc0ff8d23d0907eb936ee2f266f5b3c09e8))
* **graph-proxy:** remove parameter schema stitching ([9c52ad6](https://github.com/DiamondLightSource/workflows/commit/9c52ad6133b7847aee863fadf95264f2ed33920e))

## [0.1.8](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.7...graph-proxy@v0.1.8) (2025-08-04)


### Features

* **graph-proxy:** enable subscriptions on federation ([90fa077](https://github.com/DiamondLightSource/workflows/commit/90fa077c9924135f04214c32b3df25095e696c4e))


### Bug Fixes

* **graph-proxy:** prepend socket path to prefix ([2be5684](https://github.com/DiamondLightSource/workflows/commit/2be5684999b06bd94562369a981adbeb422d11bb))

## [0.1.7](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.6...graph-proxy@v0.1.7) (2025-07-22)


### Features

* **graph-proxy:** add start and end time to task ([f212c5e](https://github.com/DiamondLightSource/workflows/commit/f212c5e6eec3195f5d2ed71e171e34c1447c05a3))
* **graph-proxy:** implement basic workflow subscription ([d016eca](https://github.com/DiamondLightSource/workflows/commit/d016eca1b869c45ed8a7a2a33b7ac98325ff013f))
* **graph-proxy:** return full schema when provided ([251ff09](https://github.com/DiamondLightSource/workflows/commit/251ff09b3f61b1f8be5589f77b55476dd1112fa5))

## [0.1.6](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.5...graph-proxy@v0.1.6) (2025-07-07)


### Features

* **graph-proxy:** add id to Workflow to allow refetchable fragments ([45f70f5](https://github.com/DiamondLightSource/workflows/commit/45f70f5e24005482131e415e6222131ffe355d3e))
* **graph-proxy:** add optional repository field to workflow template ([77fcd20](https://github.com/DiamondLightSource/workflows/commit/77fcd207ce9d2fb837eb706e77391c3d93e7dafa))
* **graph-proxy:** add support for subscriptions ([0851293](https://github.com/DiamondLightSource/workflows/commit/0851293d5df92b6001471d8ce3040606cb63450b))
* **graph-proxy:** impliment basic workflow subscription ([3e6e7a0](https://github.com/DiamondLightSource/workflows/commit/3e6e7a0bacad5fcaa310bec7e841b89894925e7b))
* **graph-proxy:** json forms serializer accepts options field ([b70c5b5](https://github.com/DiamondLightSource/workflows/commit/b70c5b5625c147c35b9ea8cd221acbe5d81d3ce6))


### Bug Fixes

* **graph-proxy:** json forms categorization incorrectly de-serialized ([7e0e17b](https://github.com/DiamondLightSource/workflows/commit/7e0e17b9173e6bbb6256f670dd50b2af0eb05b09))

## [0.1.5](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.4...graph-proxy@v0.1.5) (2025-05-28)


### Features

* **graph-proxy:** add node type ([db6906d](https://github.com/DiamondLightSource/workflows/commit/db6906d9a7747a0c3a48a29e29c5dd765385eb38))
* **graph-proxy:** add options to ui schema ([f9ad40c](https://github.com/DiamondLightSource/workflows/commit/f9ad40cb742deb9a81c5ad7465206213c6a9babd))


### Bug Fixes

* **graph-proxy:** increase limit for workflow templates ([d43d2e8](https://github.com/DiamondLightSource/workflows/commit/d43d2e8e88d677c87720612162184dbbd0ad9f16))

## [0.1.4](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.3...graph-proxy@v0.1.4) (2025-05-19)


### Features

* **graph-proxy:** added filtering for workflow templates ([698622f](https://github.com/DiamondLightSource/workflows/commit/698622f41c354544123d3242f393dd1470e47089))


### Bug Fixes

* **graph-proxy:** expanded dev-container env ([bdee3ab](https://github.com/DiamondLightSource/workflows/commit/bdee3ab3730d7127ebe2edbd268a33175e259085))
* **graph-proxy:** only show desired inputs when submitting to UI ([26d8028](https://github.com/DiamondLightSource/workflows/commit/26d80284f02137add10167a7cb174cfd86152643))

## [0.1.3](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.2...graph-proxy@v0.1.3) (2025-04-24)


### Features

* **graph-proxy:** increase the limit on requested workflows ([f004818](https://github.com/DiamondLightSource/workflows/commit/f00481851d48eaebbd710a74b3c41f937938b712))
* **graph-proxy:** limit number of returned workflows templates results ([9f0e006](https://github.com/DiamondLightSource/workflows/commit/9f0e0065f95c367e4b294e8e4eb5cc852b8c4a6f))
## [0.1.2](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.1...graph-proxy@v0.1.2) (2025-04-15)


### Features

* **graph-proxy:** add parameters to graph ([a258172](https://github.com/DiamondLightSource/workflows/commit/a2581726919ff15706a5c16ac4937d19b3750d8a))
* **graph-proxy:** added filter by creator ([6bd7c42](https://github.com/DiamondLightSource/workflows/commit/6bd7c42a0e35d7c14d301cc9f14961df265cbd4b))
* **graph-proxy:** added template ref to graph ([be3e3ed](https://github.com/DiamondLightSource/workflows/commit/be3e3edb0e4ace02c572a1cb2d75f141fe586af5))
* **graph-proxy:** added test for creator filter ([e1fe530](https://github.com/DiamondLightSource/workflows/commit/e1fe530c6cd798d8e7a5d0faa89ebef7f9775a87))
* **graph-proxy:** restructured filter to accept multiple filters ([383c8be](https://github.com/DiamondLightSource/workflows/commit/383c8bebc92c3ecb43ca4b035a427427f78e381b))
* **graph-proxy:** test case for workflow_template_ref ([6b99d4b](https://github.com/DiamondLightSource/workflows/commit/6b99d4b83aa88e4685ea5d8e03223cb2d89f5b0a))
* **graph-proxy:** test for parameters ([74bf0e0](https://github.com/DiamondLightSource/workflows/commit/74bf0e0098b2e247540409617613c91f2ad33587))


### Bug Fixes

* **backend:** move mockito to workspace level ([37c80ab](https://github.com/DiamondLightSource/workflows/commit/37c80ab152ef5610d87578a4602ad8583d0931a1))
* **graph-proxy:** add status filters to workflows query ([f60007b](https://github.com/DiamondLightSource/workflows/commit/f60007b025669baf6cc5d90819290fb1f900e626))
* **graph-proxy:** add tests for workflows status filter ([e5f35fd](https://github.com/DiamondLightSource/workflows/commit/e5f35fd475a6e733c20f612c0321829dd6a99eb6))
* **graph-proxy:** configure s3 client ([877c596](https://github.com/DiamondLightSource/workflows/commit/877c59684e215407d13a25b43d5f5dbf1c165f16))
* **graph-proxy:** fix incorrect dir in exclude config ([509cf64](https://github.com/DiamondLightSource/workflows/commit/509cf6486d2446ce2b1bc28af1da33b8995c4f4a))
* **graph-proxy:** generated presigned url for artifacts ([10c7ac7](https://github.com/DiamondLightSource/workflows/commit/10c7ac7bcae050bc9b1feeb633b761f40c076791))
* **graph-proxy:** name all telemetry instruments ([c87cfd3](https://github.com/DiamondLightSource/workflows/commit/c87cfd3e92685527279f22914b87c8013f2ac4f1))
* **graph-proxy:** remove metadata from Tasks ([4f143db](https://github.com/DiamondLightSource/workflows/commit/4f143db8280af3e08996a99699f6bbcd1d4372f9))
* **graph-proxy:** removed broken 'short' from cli args ([0dc967e](https://github.com/DiamondLightSource/workflows/commit/0dc967e863f4688433e2d4d9fbd97367d4044c62))
* **graph-proxy:** removed overly-descriptive name for template_ref ([3ea4e99](https://github.com/DiamondLightSource/workflows/commit/3ea4e9915a3a1febd5cd63cc0f3fb9fbec8ade34))
* **graph-proxy:** test artifact download url ([e675f19](https://github.com/DiamondLightSource/workflows/commit/e675f19a4cca6451450fa30f1e1af1bec2aac39b))
* **graph-proxy:** updated tests for restructuring ([4d1e153](https://github.com/DiamondLightSource/workflows/commit/4d1e153803a39a8091bfa0559c2f974205870fe7))

## [0.1.1](https://github.com/DiamondLightSource/workflows/compare/graph-proxy@v0.1.0...graph-proxy@v0.1.1) (2025-03-12)


### Bug Fixes

* **backend:** move common dependencies to workspace ([20f8058](https://github.com/DiamondLightSource/workflows/commit/20f8058d311c12a7f4582f2833f5944a697bb1a5))
* **graph-proxy:** move to backend dir ([653e66b](https://github.com/DiamondLightSource/workflows/commit/653e66bae377119c1c225bfe2472bbaa2e0ce5de))
* **graph-proxy:** use telemetry library ([8e7d7ec](https://github.com/DiamondLightSource/workflows/commit/8e7d7ec178e31e053e8c7d5fa9affa5767fed84f))
