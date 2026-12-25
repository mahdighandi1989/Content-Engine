# How a category is judged

Fixed on 25 December 2026, before the second round of evidence. I had already seen a first round of about twenty searches when I wrote this, so it is not a blind test. The verdict is computed from [`evidence.json`](./evidence.json) by [`tools/verdict.py`](../tools/verdict.py), not decided by hand.

## What counts as evidence

| Counts | Does not count |
|---|---|
| **Paid downloads of one design** on Cults3D (a paid file is downloaded after it is bought) | Downloads of a free design |
| **Reviews of the item itself** on Etsy | The rating count of the whole shop, except as seller evidence |
| **Total US$ sales** a Cults3D seller profile shows, or **shop sales** on Etsy | Badges such as "Popular Seller", without a number |
| A price seen on the listing | A price from an article or from memory |

- Every row needs a link and the date it was read.
- A number I did not see is written as "not seen". It is never estimated.
- **Listings that sell because of a character, a brand logo or a sculpture do not count** (Groot, Hollow Knight, dragons). We cannot sell the first two and cannot make the third with parametric code.
- We sell **files**, so the evidence is file listings. Printed goods are background only.

## Four questions per category

1. **Buyers on the listing:** at least 3 paid file listings from 3 different sellers, each with 20 or more paid downloads (Cults3D) or 20 or more item reviews (Etsy)?
2. **Sellers earning:** at least 3 different sellers active in the category with US$300 or more recorded sales on Cults3D, or 1,000 or more shop sales on Etsy?
3. **Alive in 2026:** at least one buyer signal dated 2026 (a dated review, or a count that grew between two dated snapshots)?
4. **Room on price:** at least 3 paid listings from 3 different sellers at US$2.50 or more (regular price), each with at least one recorded buyer?

| Yes answers | Verdict | What happens |
|---|---|---|
| 4 | **strong** | can be chosen |
| 3 | **medium** | chosen only if fewer than two are strong |
| 0 to 2 | **weak** | dropped |

**Choosing two among the strong ones:** the higher sum of listing-level buyers (paid downloads plus item reviews) wins. On a tie, the higher median of Cults3D sales per design wins.
