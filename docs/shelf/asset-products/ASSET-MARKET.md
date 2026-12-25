# Which of our existing assets do people already pay for?

Status: verdicts of 25 December 2026. The bar was fixed and committed before the evidence was collected, and it has not been changed since. This is evidence only: nothing was designed, listed, published or bought.

## The answer

**One of the five passes: asset 4, the MT5/MQL5 trading tooling, and only as a service.** People pay to have their own trading rules written as a MetaTrader 5 robot and tested. MQL5.com, the site run by the makers of MetaTrader, reports over 100,000 finished projects worth US$7 million by June 2024, about US$70 each on average [A4-01](https://www.mql5.com/en/articles/1019). I counted 6,079 paid orders, jobs and reviews at 10 sellers on three marketplaces.

**That people pay does not mean a newcomer wins the orders.** Developers on MQL5.com write about fewer orders [A4-52](https://www.mql5.com/en/forum/518794) [A4-53](https://www.mql5.com/en/forum/394163/page4980) and 40 to 90 applicants for a single one [A4-51](https://www.mql5.com/en/forum/524184/page3), and a new seller starts without reviews.

**As a finished product, none of the five passes.** The closest is asset 4 again: ready-made trade panels and trade copiers for MetaTrader. I counted 1,429 buyer reviews at 7 sellers in the MQL5 shop. But that is one marketplace and the bar asks for two, sellers there report falling sales [A4-50](https://www.mql5.com/en/forum/524184), and this repository does not show whether one of our tools is ready to sell.

| Asset | Verdict | What people pay for | Going price | What decides it for ours |
|---|---|---|---|---|
| 1. Persian content engine | People pay, but not for this | Finished videos in English | US$50–200 an order | Ours are in Persian, where most jobs I found offer US$1.50–6 a video |
| 2. 250 content packs | **No real paying demand found** | Nothing comparable found in Persian | English packs US$2–7; Persian design templates US$0.17–1.20 | No sale of such a Persian pack found |
| 3. Books into study material | People pay, but not for this | Question sets and course material made to order, in English | US$50–600 an order | No English sample yet, and text from commercial books cannot be resold |
| 4. MT5/MQL5 tooling | **Proven, as a service** | A robot written and tested to the customer's own rules | US$30 minimum, about US$70 on average on MQL5.com; mostly US$50–600 on Fiverr | Nothing has to be built before the first order, but orders are reported to be falling |
| 5. 3D detective city | People pay, but not for this | City packages that open in Unity or Unreal | US$20–300 a package | Ours is an engine of its own, not such a package |

## How to read the numbers

- **Nearly all numbers come from a search tool that keeps copies of the pages**, not from the pages themselves, so some can be months old. For every row, `evidence.json` holds the exact words, the link and how it was read.
- **To check or refresh a number, open its link by hand, not with a script.** The terms of MQL5.com do not allow automated reading ([section 3.7](https://www.mql5.com/en/about/terms)), and the [robots file](https://www.freelancer.com/robots.txt) of Freelancer.com shuts out Anthropic's crawler.
- An ID such as [A4-01](https://www.mql5.com/en/articles/1019) is a link to the page and the name of the row in `evidence.json`.
- **Counted as paid:** orders, jobs, projects and reviews of a single seller. Fiverr takes reviews only on orders [R-01](https://help.fiverr.com/hc/en-us/articles/360049982353-Leaving-and-managing-reviews-on-Fiverr). Unity takes them from people who downloaded the package [R-02](https://docs.unity.com/en-us/asset-store/publishing/upm-packages/reviews). The MQL5 shop takes them only from buyers when a product costs money [R-04](https://www.mql5.com/en/market/rules). Upwork and MQL5 counts cover everything that person did on the site, not only this kind of work. A month in the title of an Upwork page dates the page, not the orders.
- **Not counted:** posted budgets, open jobs, price lists, and totals of a whole site.
- Toman prices are converted at 291,206 toman to the dollar [R-03](https://github.com/mahdighandi1989/Content-Engine/blob/production-sprint-20261225/shelf/BUYERS.md).

## The bar

An asset is **PROVEN** only if all five are true. There is no "medium".

1. **Money changed hands.** At least 5 independent sellers or buyers show paid transactions for the same outcome (a sales counter, reviews only buyers can leave, or a finished job with an amount), on at least 2 marketplaces. A listing or an open job without a payment does not count here.
2. **It is live.** At least 3 of the sources are dated within the last 90 days, or were open on the day I read them.
3. **The price is worth one person's time.** The usual paid price is at least US$20 per order, or US$10 per month. A market where most sales are below that fails, however many there are.
4. **We already have it.** The asset, as it exists today, produces the outcome buyers pay for: right language, right format, and we have the right to sell it. If a new product must be built first, this fails.
5. **One person can deliver it online.** No team, no licence from a regulator, no audience needed first: buyers are already on the marketplace or post jobs there.

The other two possible verdicts:

- **PEOPLE PAY, BUT NOT FOR THIS:** 1 to 3 hold, 4 or 5 fails.
- **NO REAL PAYING DEMAND FOUND:** 1 fails.

For every asset the strongest evidence against it is listed too. If several assets are proven, the strongest is the one with the most paid transactions I could count at or above the price in point 3.

## The five points for each asset

| Point | 1. Engine | 2. Packs | 3. Books | 4. MT5 | 5. City |
|---|---|---|---|---|---|
| 1. Money changed hands | yes: 9 sellers, 2 sites | **no: 1 seller, 1 site** | yes: 9 sellers, 2 sites | yes: 10 sellers, 3 sites | yes: 7 publishers, 2 stores |
| 2. It is live | yes: 3 dated sources | **no: 1 dated source** | yes: 6 | yes: 4 | yes: 5, all new offers |
| 3. Worth one person's time | yes in English, no in Persian | **no** | yes | yes | yes |
| 4. We already have it | **no** | nothing to compare with | **no** | yes, narrowly | **no** |
| 5. One person, online | yes | yes | yes | yes | yes |

## 1. Persian content engine: people pay, but not for this

What people pay for is finished videos without a presenter, in English:

| Source | Seller | Price | Proof of payment |
|---|---|---|---|
| [A1-01](https://www.fiverr.com/youtube_studio/edit-top-10-youtube-videos-with-copyright-free-stock) | youtube_studio, Fiverr | from US$30 | 1,492 reviews |
| [A1-02](https://www.fiverr.com/razwan_2728/create-faceless-top-10-videos-cash-cow-videos-youtube-automation-for-you) | razwan_2728, Fiverr | from US$10 | 372 reviews |
| [A1-03](https://www.fiverr.com/cashcow_az/make-professional-top-10-viral-faceless-cash-cow-youtube-videos) | cashcow_az, Fiverr | from US$20 | 267 reviews |
| [A1-04](https://www.fiverr.com/ayeshanoor66338/setup-youtube-automation-channel-and-create-top-10-faceless-cash-cow-videos) | ayeshanoor66338, Fiverr | from US$10 | 94 reviews |
| [A1-05](https://www.fiverr.com/liam_smith99/create-cash-cow-channel-top-10-faceless-videos-and-youtube-automation) | liam_smith99, Fiverr | from US$10 | 68 reviews, 24 orders waiting |
| [A1-06](https://www.fiverr.com/noor_studio4/create-top-10-cash-cow-faceless-videos-and-cash-cow-youtube-automation-channel) | noor_studio4, Fiverr | an order of US$50–100 | price tags beside buyer reviews |
| [A1-07](https://www.fiverr.com/arsal__creator/be-your-faceless-cash-cow-youtube-video-creator) | arsal__creator, Fiverr | an order of US$100–200 | price tags beside buyer reviews |
| [A1-08](https://www.fiverr.com/asifedts45632/create-top-10-cash-cow-faceless-videos-and-cash-cow-youtube-automation-channel) | asifedts45632, Fiverr | an order of US$100–200 | price tags beside buyer reviews |
| [A1-09](https://www.upwork.com/hire/faceless-youtube-editors/) | an editor of such videos, Upwork | at least US$120 a job on average | 250 jobs, over US$30,000 earned |

**Going price:** offers in English start at US$10–30, and the three order prices I could read are US$50–200. In Persian it is a different market: 20 teaching reels for 9,000,000 toman, about US$1.55 each [A1-20](https://www.karlancer.com/jobs/artificial-intelligence); an AI video for a YouTube channel for 500,000 to 1,500,000 toman, US$1.72–5.15 [A1-22](https://parscoders.com/project/619062/%D8%AA%D9%88%D9%84%DB%8C%D8%AF-%D9%88%DB%8C%D8%AF%DB%8C%D9%88-%D8%A8%D8%A7-%D9%87%D9%88%D8%B4-%D9%85%D8%B5%D9%86%D9%88%D8%B9%DB%8C-%D8%A8%D8%B1%D8%A7%DB%8C-%DB%8C%D9%88%D8%AA%DB%8C%D9%88%D8%A8); editing reels for US$1.37–6.18 [A1-41](https://www.karlancer.com/projects/%D8%AA%D8%AF%D9%88%DB%8C%D9%86-%D8%A7%D8%AF%DB%8C%D8%AA-%D8%AD%D8%B1%D9%81%D9%87%D8%A7%DB%8C-%D9%88%DB%8C%D8%AF%D8%A6%D9%88%D9%87%D8%A7%DB%8C-%D8%B1%DB%8C%D9%84%D8%B2-%D8%A7%DB%8C%D9%86%D8%B3%D8%AA%D8%A7%DA%AF%D8%B1%D8%A7%D9%85-1e82roen583w). Two jobs for Persian speakers on Upwork offer US$12 and US$40 [A1-18](https://www.upwork.com/freelance-jobs/persian-farsi/) [A1-19](https://www.upwork.com/freelance-jobs/persian/). The other research in this repository, on Persian shop content, came to the same result: buyers exist, a price of US$20–50 does not [A1-26](https://github.com/mahdighandi1989/Content-Engine/blob/production-sprint-20261225/shelf/BUYERS.md).

**What one person could deliver today:** Persian reels and short videos to order on Karlancer or Parscoders, sent as files. At these prices it does not pay for the time.

**A second outcome, below the bar:** some clients pay to have content automation built in their own accounts. I found 4 sellers with 81 reviews, all on Fiverr, with orders between US$50 and US$800 [A1-12](https://www.fiverr.com/ola_lindblom/automate-your-social-media-posting-with-ai) [A1-13](https://www.fiverr.com/sodiq_nova/automate-social-media-posts-using-ai-and-make-com-automation) [A1-14](https://www.fiverr.com/olaluji_victor/n8n-wordpress-automation-zapier-social-media-automation-make-com-whatsapp-api) [A1-15](https://www.fiverr.com/gigs/n8n-youtube). The bar asks for 5 sellers on 2 sites. Open jobs run from US$10 [A1-17](https://www.upwork.com/freelance-jobs/apply/Simple-n8n-Workflow-for-Content_~022133972790046944392/) to US$4,500 [A1-16](https://www.upwork.com/freelance-jobs/apply/Make-com-and-GoHighLevel-Automation-Specialist-Staff-Operated-Social-Media-and-Video-Workflow_~022134033544804021533/), both posted on 18 December 2026.

**Strongest evidence against:**

- Many reviews of the big video sellers use nearly identical wording, so their stars prove little [A1-40](https://www.fiverr.com/youtube_studio/edit-top-10-youtube-videos-with-copyright-free-stock).
- Our own channel had 6,865 views and 90.6 hours of watch time in 28 days [A1-30](https://github.com/mahdighandi1989/Content-Engine/blob/main/docs/market_research.md). Its results are not a selling point yet.
- Since July 2025, YouTube's rule on videos that may not earn money names repetitive and mass-produced content outright [A1-29](https://www.autoaishorts.com/blog/youtube-inauthentic-content-policy-faceless-channels).

**What would change the verdict:** a finished English video made by the engine for a client's channel. That is a new product.

## 2. 250 content packs: no real paying demand found

I did not find the 250 packs on any branch of this repository. I judged them by your description and assumed they are in Persian.

Four searches for ready-made Persian posts, quizzes, quote cards and Telegram packs found no listing that shows a price and a sale (`nothing_found` in `evidence.json`). The nearest things:

| Source | What it is | Price | Proof of payment |
|---|---|---|---|
| [A2-01](https://www.etsy.com/listing/1866542700/100-dfy-reels-carousels-for-instagram?lang_mismatch=1) | English pack "100 DFY Reels + Carousels", Etsy | not shown | 54 reviews |
| [A2-02](https://www.etsy.com/pt/listing/1737261953/100-done-for-you-reels-hooks-captions) | English pack of 100 hooks and captions, Etsy | US$3 | none shown |
| [A2-03](https://www.etsy.com/listing/1455999517/100-done-for-you-social-media-content) | English content pack for one trade, Etsy | US$7 | none shown |
| [A2-06](https://tarqand.ir/product/instagram-cover-psd-png-pack/) | Persian design templates, over 500 posts and stories | 259,000 toman, US$0.89 | none shown |
| [A2-07](https://parcian.com/product/instagram-post-template-18/) | One Persian design template | not shown | 44 sales, the only Persian sales counter I found |
| [A2-09](https://www.upwork.com/freelance-jobs/apply/Arabic-Trivia-Cultural-Quiz-Content-Writer_~022112456253231716647/) | Job: write 1,500 sourced quiz questions in Arabic, as a first step | US$200 | open job, no payment shown |

**Going price:** US$2–7 for an English pack. US$0.17–1.20 for Persian design templates [A2-05](https://wallz.ir/product/1363/%D9%82%D8%A7%D9%84%D8%A8-%D8%A2%D9%85%D8%A7%D8%AF%D9%87-%D9%BE%D8%B3%D8%AA-%D8%A7%DB%8C%D9%86%D8%B3%D8%AA%D8%A7%DA%AF%D8%B1%D8%A7%D9%85-%D8%A8%D8%B3%D8%AA%D9%87-10-%DA%A9%D8%A7%D9%88%D8%B1-%D8%A7/) [A2-06](https://tarqand.ir/product/instagram-cover-psd-png-pack/), and some are free [A2-08](https://ezdesign.ir/item/instagram-post-template-package/).

**What one person could deliver:** a download in a file shop. I found nobody who shows sales of that. Persian page owners look for a person who runs the page instead; one such job offers 1,500,000 to 3,000,000 toman, US$5.15–10 [A2-10](https://www.karlancer.com/projects/%D8%A7%D8%AF%D9%85%DB%8C%D9%86-%D8%AA%D9%88%D9%84%DB%8C%D8%AF-%D9%85%D8%AD%D8%AA%D9%88%D8%A7-%D8%A7%DB%8C%D9%86%D8%B3%D8%AA%D8%A7%DA%AF%D8%B1%D8%A7%D9%85-%D8%A7%D9%81%D8%B2%D8%A7%DB%8C%D8%B4-%D9%81%D8%B1%D9%88%D8%B4-2m6m2o34n850).

**Strongest evidence against:** even the English packs cost too little to pass the bar.

## 3. Books and courses into study material: people pay, but not for this

What people pay for is made to order, in English:

| Source | Seller | Price | Proof of payment |
|---|---|---|---|
| [A3-01](https://www.fiverr.com/tacuki/create-questions-for-your-quiz) | tacuki, Fiverr: quiz questions | from US$30; orders of US$50–100, US$400–600 | 323 orders |
| [A3-02](https://www.fiverr.com/duresameenadeel/transform-documents-into-anki-flashcards) | duresameenadeel, Fiverr: flashcards from a PDF | from US$10 | 139 reviews |
| [A3-03](https://www.fiverr.com/maro_con/do-online-course-promotion-online-course-udemy-course-promotion-online-course) | maro_con, Fiverr: books into courses | from US$30; orders of US$50–100, US$200–400 | price tags beside buyer reviews |
| [A3-04](https://www.fiverr.com/muhammadameer79/create-study-guides-to-help-you-in-your-subjects) | muhammadameer79, Fiverr: study guides | from US$5; orders of US$100–200 | price tags beside buyer reviews |
| [A3-05](https://www.upwork.com/hire/lesson-plan-writers/) | Anjanette F., Upwork: course creation | US$30 an hour | 185 jobs, over US$300,000 earned |
| [A3-06](https://www.upwork.com/hire/lesson-plan-writers/) | Kellie Z., Upwork: lessons and tests | US$50 an hour | 68 jobs, over US$100,000 earned |
| [A3-07](https://www.upwork.com/hire/instructional-designers/) | Naveen N., Upwork: course design | US$20 an hour | 301 jobs |
| [A3-08](https://www.upwork.com/hire/instructional-designers/) | Belinda O., Upwork: course design | US$48 an hour | 52 jobs, over US$70,000 earned |
| [A3-09](https://www.upwork.com/hire/educational-writers/) | Nasreen B., Upwork: educational writing | US$10 an hour | 158 jobs, over US$9,000 earned |

**Going price:** US$50–600 an order on Fiverr; tacuki's order at US$400–600 was for 500 questions [A3-01](https://www.fiverr.com/tacuki/create-questions-for-your-quiz). Upwork's own guide says US$1,200–2,500 for an assessment project [A3-10](https://www.upwork.com/hire/curriculum-developer/). There are also jobs at US$5, posted on 20 October [A3-11](https://www.upwork.com/freelance-jobs/apply/Written-Exam-Question-Banks-Word-PDF-Daily-Schedule-Specialist-Cybersecurity_~022112434525544065606/), and US$10, posted on 14 December 2026 [A3-12](https://www.upwork.com/freelance-jobs/apply/PDF-Excel-Data-Extraction-Specialist_~022132514612951068012/).

**What one person could deliver:** the client sends their own training material and gets back a question bank or study guide as Word, PDF or flashcards, with the source of every answer.

**Why it fails:** the output I could see in this repository is Persian, and these buyers order in English. Material taken from commercial books cannot be resold.

**Strongest evidence against:**

- One buyer of a question bank rules out AI tools in the job title [A3-13](https://www.freelancer.com/projects/training/cybersecurity-exam-question-bank-creator).
- Etsy bans guides and e-books whose instructions were written by AI [A3-14](https://www.etsy.com/seller-handbook/article/1275449912004).
- I found no buyer who pays extra for citations, which is what sets this pipeline apart.
- In Persian, an e-book for teachers is priced at 60,000 toman, US$0.21 [A3-15](https://taaghche.com/book/193565/).

**What would change the verdict:** one English sample from a document we have the rights to. This is the nearest miss of the four. Making the sample is production, so I have not made it.

## 4. MT5/MQL5 trading tooling: proven, as a service

What people pay for is their own trading rules, written as a robot for MetaTrader and tested:

| Source | Seller | Price | Proof of payment |
|---|---|---|---|
| [A4-06](https://www.mql5.com/en/job/165454) | a developer on MQL5 Freelance | not shown | 2,942 projects |
| [A4-07](https://www.mql5.com/en/job/229285) | a second developer on MQL5 Freelance | not shown | 553 projects |
| [A4-08](https://www.mql5.com/en/job/252189) | a third developer on MQL5 Freelance | answered an order of US$200–400 | 198 projects |
| [A4-10](https://www.fiverr.com/mubinbhaiya/create-your-forex-expert-advisor-for-mt4-or-mt5-based-on-your-strategy) | mubinbhaiya, Fiverr | from US$500; orders of US$50–100, US$200–400, US$400–600, US$1,000–1,500 | 212 orders |
| [A4-12](https://www.fiverr.com/amilasbandara/create-or-modify-mt4-indicator-or-expert-advisor) | amilasbandara, Fiverr | from US$120; orders of US$200–400, US$400–600 | 562 reviews |
| [A4-13](https://www.fiverr.com/fariamuzffar/program-metatrader-expert-advisor-mt4-mt5-ea-in-mql4-mql5) | fariamuzffar, Fiverr | from US$70; orders of US$50–100, US$100–200 | 146 orders |
| [A4-14](https://www.upwork.com/hire/mql-5-freelancers/) | Abdelmaseh A., Upwork | US$30 an hour | 545 jobs, over US$100,000 earned |
| [A4-15](https://www.upwork.com/hire/mql-5-freelancers/) | Niyi B., Upwork | US$56 an hour | 521 jobs, over US$200,000 earned |
| [A4-16](https://www.upwork.com/hire/mql-5-freelancers/) | Andrii M., Upwork | US$45 an hour | 311 jobs, over US$100,000 earned |
| [A4-18](https://www.upwork.com/hire/mql-5-freelancers/) | Moamen G., Upwork | US$30 an hour | 89 jobs, over US$50,000 earned |

The market is live: the newest robot order on the list is dated 23 December 2026 [A4-38](https://www.mql5.com/en/job/expert), and an order of US$320–390 asked for a start on 24 November [A4-22](https://www.mql5.com/en/job/252977). It seems to be shrinking, though; see the evidence against it below.

**Going price:**

- **MQL5 Freelance:** at least US$30 an order [A4-26](https://www.mql5.com/en/forum/204680), about US$70 on average over all finished projects [A4-01](https://www.mql5.com/en/articles/1019). I could read the posted budgets of 22 recent orders. The lowest price offered is US$30 in 10 of them and US$100 or more in 10; the highest goes up to US$800 [A4-21](https://www.mql5.com/en/job/252977). They are the ones the search tool returned, not a random sample.
- **Fiverr:** price tags beside reviews are mostly US$50–600 [A4-10](https://www.fiverr.com/mubinbhaiya/create-your-forex-expert-advisor-for-mt4-or-mt5-based-on-your-strategy) [A4-12](https://www.fiverr.com/amilasbandara/create-or-modify-mt4-indicator-or-expert-advisor) [A4-13](https://www.fiverr.com/fariamuzffar/program-metatrader-expert-advisor-mt4-mt5-ea-in-mql4-mql5).
- **Upwork:** US$30–56 an hour. The four people in the table earned at least US$180–560 a job on average.

**What one person delivers:** the customer writes down the rules. Back go the source file, the compiled file, a settings file and a Strategy Tester report, in English. Finished orders took from 3 hours to 39 days, several of them 1 to 2 days [A4-09](https://www.mql5.com/en/job/161397). MQL5 holds the customer's money until the work is accepted, keeps 10% [A4-40](https://www.mql5.com/en/job/rules), and releases the rest after two weeks [A4-25](https://www.mql5.com/en/job/rules).

**Why point 4 is a narrow pass:** every order is new code, so what is sold is work, not a finished file. It passes because nothing has to be built before the first order: the tooling is already MQL5, and the result is code and a test report, not Persian text. Read the same way, asset 1 still fails (too few sellers of automation) and so does asset 3 (language).

**Licence:** as far as I know, writing a customer's own rules as code needs no licence. Selling signals or promising a return is a different business and is not part of this.

### The same asset as a finished tool: not proven yet

Traders who trade by hand also buy ready-made tools: panels that place a trade and work out its size, and copiers that repeat a trade in another account. Of everything I looked at for the five assets, this comes closest to a product that is built once and sold many times.

| Source | Tool and seller | Price | Proof of payment |
|---|---|---|---|
| [A4-41](https://www.mql5.com/en/market/product/39150) | Forex Trade Manager MT5, InvestSoft | US$99 | 697 ratings, 65 purchases a month |
| [A4-45](https://www.mql5.com/en/market/mt5/utility/paid) | Trade Assistant MT5, Evgeniy Kravchenko | US$50–120 | 216 ratings |
| [A4-42](https://www.mql5.com/en/market/product/35049) | TradePanel MT5, Alfiya Fazylova | US$100 | 176 ratings |
| [A4-43](https://www.mql5.com/en/market/product/68951) | Local Trade Copier EA MT5, Juvenille Emperor Limited | US$50 | 149 ratings |
| [A4-44](https://www.mql5.com/en/market/mt5/utility) | Trade Dashboard MT5, Fatemeh Ameri | US$50–99 | 118 ratings |
| [A4-46](https://www.mql5.com/en/market/product/57900) | Telegram To MT5 Copier, Trinh Dat | US$149 | 48 ratings |
| [A4-47](https://www.mql5.com/en/market/product/71145) | Trade Assistant 38 in 1, Makarii Gubaydullin | US$69 | 25 reviews |

Where the table shows two prices, two copies of the page disagree.

**Going price:** mostly US$50–150 once, some also for rent, such as US$30 for three months [A4-42](https://www.mql5.com/en/market/product/35049). The shop allows no price below US$30 and keeps 20% [R-04](https://www.mql5.com/en/market/rules). Outside the shop, one copier costs US$29–199 a month [A4-48](https://nexusfi.com/d/indicators/local-trade-copier/).

**Why it is not proven:**

- I found countable sales in one marketplace only. The bar asks for two.
- One seller put a robot into the shop on 29 September 2026. By mid-November it had ten demo downloads and no sale. They write that in this shop "the median product sells nothing" [A4-49](https://www.mql5.com/en/blogs/post/781428).
- In December 2026 one seller there reports a significant decline in sales and demo downloads, and another says they sold one copy across 12 products [A4-50](https://www.mql5.com/en/forum/524184).
- The tooling is not in this repository, so I cannot say whether one of our tools is a finished panel or copier.

### Other shapes that are not proven

- **A ready-made robot.** In the MQL5 shop the top five listings hold 47% of the reviews [A4-34](https://www.mql5.com/en/blogs/post/776753), and an honest seller would need results that hold on data the robot was not tuned on.
- **A backtest report on its own.** One seller has 146 reviews at prices from US$15 [A4-35](https://www.fiverr.com/vslip_/backtest-your-trading-strategy-in-tradingview). Another asks US$150 and has 2 orders [A4-36](https://www.fiverr.com/algotechdev904/run-thorough-backtest-to-optimize-your-forex-or-crypto-trading-strategy).
- **The same work inside Iran.** One such job offers 100,000 to 500,000 toman, US$0.34–1.72 [A4-37](https://karlancer.com/projects/30256).

### Strongest evidence against the service

- **Orders seem to be falling.** In July 2026 one developer reported a large drop in orders for indicators and more applicants for each [A4-53](https://www.mql5.com/en/forum/394163/page4980). In October another asked whether others see fewer orders too [A4-52](https://www.mql5.com/en/forum/518794). These are reports, not counts: I found no official figure per month.
- **It is crowded.** One developer sees 40 to 90 applicants for a single job, many of them with no finished project [A4-51](https://www.mql5.com/en/forum/524184/page3). Over 650 developers offer their services on MQL5 [A4-28](https://www.metaquotes.net/en/services/freelance), and Fiverr lists 1,340 services for trading robots [A4-54](https://www.fiverr.com/gigs/expert-advisor). One developer says they applied to 128 jobs and got 2 [A4-29](https://www.mql5.com/en/forum/509062/page1).
- **AI takes part of the work.** In a forum poll of seven developers in April 2026, four say they get clearly less work because of it [A4-29](https://www.mql5.com/en/forum/509062/page1).
- **Some orders end in a dispute.** One developer had 57 arbitration cases in 553 projects [A4-07](https://www.mql5.com/en/job/229285).

## 5. 3D detective city engine: people pay, but not for this

What people pay for is a city package that opens in Unity or Unreal:

| Source | Package and publisher | Price | Proof of payment |
|---|---|---|---|
| [A5-01](https://assetstore.unity.com/packages/3d/environments/urban/fantastic-city-generator-157625/reviews) | Fantastic City Generator by MasterPixel3D, Unity Asset Store | US$300 | 67 reviews |
| [A5-02](https://assetstore.unity.com/popular-assets/cities) | POLYGON City Pack by Synty Studios, Unity Asset Store | US$20 | 159 ratings |
| [A5-03](https://assetstore.unity.com/popular-assets/cities) | Modular City Alley Pack by Finward Studios, Unity Asset Store | US$22.50 | 60 ratings |
| [A5-04](https://assetstore.unity.com/popular-assets/cities) | Megacity by ithappy, Unity Asset Store | US$124.50 | 30 ratings |
| [A5-05](https://assetstore.unity.com/packages/3d/environments/urban/city-builder-urban-180722) | City Builder: Urban by ReversedInt, Unity Asset Store | US$24.99 | 34 reviews |
| [A5-06](https://unrealengine.com/marketplace/en-US/product/procedural-city-generator/reviews) | Procedural City Generator by Coqui Games, Unreal Marketplace | US$149.99 | 43 reviews |
| [A5-07](https://unrealengine.com/marketplace/en-US/product/procedural-city-creator-bundle/reviews) | Interactive Procedural City Generator by Procedural World Lab, Unreal Marketplace | US$199.99 | 32 reviews |

**Going price:** US$20–300 a package.

**What one person could deliver:** a package for Unity or Unreal, uploaded once and sold as a download. For an engine of its own, the only shape I found is selling the code, and there I saw offers but no payment: a complete browser game with all rights for US$200 [A5-14](https://itch.io/t/7188410/lfp-for-sale-complete-3d-threejs-game-source-code-full-ip-rights-200), and two buyers who offer up to US$5,000 a game [A5-17](https://www.upwork.com/freelance-jobs/apply/Game-Developers-Unity-Unreal-Web-Mobile-Paid-Dev-Tasks-Buying-Full-Game-Codebases_~022098306416000547134/) [A5-18](https://itch.io/t/7450658/buyer-unity-unreal-engine-game-source-code-up-to-5000-per-game).

**A finished game sells, but that is a studio's work:** Shadows of Doubt, a detective game in a generated city, costs US$24.99 and has sold an estimated 336,000 copies [A5-13](https://raijin.gg/app/986130/Shadows_of_Doubt).

**Strongest evidence against:** five new city generators came out in the Unity store between 6 October and 7 December 2026 [A5-12](https://assetstore.unity.com/packages/tools/modeling/city-generator-procedural-city-traffic-crowd-simulation-407120) [A5-11](https://assetstore.unity.com/packages/tools/level-design/real-cities-procedural-city-generator-real-world-buildings-destr-426046) [A5-10](https://assetstore.unity.com/packages/tools/level-design/stonedrum-city-generator-427950) [A5-09](https://assetstore.unity.com/packages/tools/level-design/procgen-procedural-european-city-generator-414832) [A5-08](https://assetstore.unity.com/packages/3d/environments/urban/citycrafter-procedural-city-and-building-generator-424530), and Epic, the maker of Unreal, gives a whole city away for free [A5-16](https://www.fab.com/listings/4898e707-7855-404b-af0e-a505ee690e68?lang=en).

**What would change the verdict:** shipping the city as a Unity or Unreal package. That is a new product.

## The strongest candidate

**Asset 4, as a service: the customer's own trading rules, written and tested as a MetaTrader 5 robot, in English, on Fiverr, Upwork or MQL5 Freelance.** It is the only one that passes, so no tie-break was needed. It also has the most paid transactions I could count: 6,079, against 2,543 for English videos, 1,226 for study material and 425 for city packages.

Three things to settle before any work on it:

1. **Can the account holder be paid?** Upwork allows no accounts in Iran, North Korea, Crimea or Cuba [P-01](https://dev.to/getpaidatlas/upwork-and-fiverr-withdrawal-methods-by-country-2026-fees-minimums-timing-bpk). Freelancer.com restricts those and Syria [P-02](https://www.freelancer.com/support/employer/general/restrictions-in-some-countries). MQL5 decides by country how money can be withdrawn [P-03](https://www.mql5.com/en/articles/302). I do not know in which country the account would be registered.
2. **Can a newcomer win orders?** Nothing I found answers this. Only applying does.
3. **Is MQL5 Freelance still big enough?** This can be counted by hand. Its [list of finished orders](https://www.mql5.com/en/job?tab=close) shows the newest first, 20 to a page. Find the page where the orders are three months old and multiply its number by 20.

**The runner-up is not one of the five:** Google Apps Script work to order, the skill behind the content engine. I counted 4,187 paid orders and jobs at 9 sellers on Fiverr and Upwork [A1-31](https://www.fiverr.com/zackreynolds/add-scripting-to-your-google-spreadsheet-to-save-or-email-a-tab-as-pdf) [A1-32](https://www.fiverr.com/jaimin_vaghani/write-google-apps-script) [A1-33](https://www.fiverr.com/josephasinyo/develop-google-app-scripts) [A1-34](https://www.upwork.com/hire/google-apps-script-freelancers/). Buyers there pay for their own spreadsheets, not for a content engine, so it does not count for asset 1.

## What is missing or unchecked

- **Finished orders per month on MQL5 Freelance.** I found reports of a fall, but no official figure, and the terms of the site do not allow a count by script. Point 3 above says how to count them by hand.
- **Our MT5/MQL5 tooling itself.** It is not in this repository, so this document judges it by your description.
- **MetaQuotes' own numbers do not agree:** over 120,000 orders in February 2022 [A4-02](https://www.metaquotes.net/en/company/news/5314), over 100,000 projects by June 2024 [A4-01](https://www.mql5.com/en/articles/1019). I used the lower one.
- **Undated counters.** Those on the MQL5 order pages, 91,000 closed orders [A4-03](https://www.mql5.com/en/job/all?tab=do) and 71,000 for robots alone [A4-04](https://www.mql5.com/en/job/expert/page101?tab=close), carry no date.
- **New developers.** I found no figure for how many of these orders they win.
