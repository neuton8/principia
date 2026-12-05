# Red record: idea-backlog

## T1: Write the board check tests and fixtures, with a stub check (red)  2026-11-21
$ bash tests/backlog-check.test.sh
FAIL S3.1: exit 2, output check-board: not implemented
FAIL S6.1: skills/ideas/SKILL.md missing or its frontmatter is not name, description, disable-model-invocation, argument-hint
ok S6.2
1 pass, 15 fail
(S3.2–S3.14 fail the same way as S3.1: exit 2 from the stub; S6.2 is a guard that already holds)
sha256: 06d4119a79b74b6befbc457ed5d324ac5fcc3c2398c0c45c939a5fa33e7f6212  tests/backlog-check.test.sh
sha256: 3d9140953e192666f5bf767a83fc5059da9a7153d27be7132fc8e5d082aa13e8  tests/fixtures/backlog/s3-01-seeded.md
sha256: 775b024be48881d6b146ef8dd686e3bc4a33cc60de65250239cec8893a4d11cd  tests/fixtures/backlog/s3-02-footer.md
sha256: e5d9c268d5755537e5b7a7714e7789f5a50397df6fe3a761d90fc649c3405e16  tests/fixtures/backlog/s3-03-complete.md
sha256: 068d88463d3b0d411b22ed5b253c74f41bd6538290e57cebc638bd78d61eacba  tests/fixtures/backlog/s3-04-empty.md
sha256: e556e814dbca950bab06fdf4056acacaacaa65717452f7bada57234a67dd17d8  tests/fixtures/backlog/s3-05-basic.md
sha256: 495cd221082ce5f2441e58aff40bac44b4655716aa1595ef70386978a9416986  tests/fixtures/backlog/s3-06-colon-tags.md
sha256: 3ae8819c24074a7e32dfe45ac5fddbc510f11a7411a0cab2dbea7f7677b637b0  tests/fixtures/backlog/s3-07-dataview.md
sha256: beb3c118111a63a3ce1d6a2d37c917fb6ae37227d84554497c336213340edfef  tests/fixtures/backlog/s3-08-duplicate-id.md
sha256: 630c0e6ae30dd3186219d9c0b1dad03a822a202a42ae2f218eea37340caa412b  tests/fixtures/backlog/s3-09-planned-no-plan.md
sha256: 74869d823ce6bbb577693a095dfa9927f19907a40d88fb7b8cf26dc7a7f6302c  tests/fixtures/backlog/s3-10-x-outside-done.md
sha256: db3646a20d6ee45fdc78f86a65a4c65f5eef1969b688d513550e12630a1787d9  tests/fixtures/backlog/s3-11-wrong-columns.md
sha256: 7e0cc011ae1763c1bfc2f170d35421aca7583c22c7b17558f96d65783f0e7725  tests/fixtures/backlog/s3-12-two-space-detail.md
sha256: e9066f1ed1c356676d5c682f48481c7d3637e709a604c0316f708a38738484b8  tests/fixtures/backlog/s3-13-blank-between-cards.md
sha256: 0f3e600a57645273ce4f656ecb28022f767c76d579c98871ff6588df03498560  tests/fixtures/backlog/s3-14-repeated-tag.md
