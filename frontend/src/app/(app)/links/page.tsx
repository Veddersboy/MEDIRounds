"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";

const links = [
  {"label":"Evidence for mechanistic alterations of Ca2+ homeostasis in Type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2477745/"},
  {"label":"Intimal redox stress: accelerated atherosclerosis in metabolic syndrome and type 2 diabetes mellitus. Atheroscleropathy","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC140143/"},
  {"label":"Novel statistical classification model of type 2 diabetes mellitus patients for tailor-made prevention using data mining algorithm","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10499476/"},
  {"label":"Diabetes in old male offspring of rat dams fed a reduced protein diet","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2478537/"},
  {"label":"Type 2 diabetes--effect of compensatory oversecretion as a reason for beta-cell collapse","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2478581/"},
  {"label":"Silent coronary artery disease in type 2 diabetes mellitus: the role of Lipoprotein(a), homocysteine and apo(a) polymorphism","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC149426/"},
  {"label":"Topical hyperbaric oxygen and low energy laser therapy for chronic diabetic foot ulcers resistant to conventional treatment","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2588691/"},
  {"label":"Therapeutic targets for type 2 diabetes post-UKPDS","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9665544/"},
  {"label":"Type 2 diabetes in practice","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1480380/"},
  {"label":"Anti-atherogenic effects of fibrates in type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC59525/"},
  {"label":"A case-control study of risk factors for development of type 2 diabetes: emphasis on physical activity","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10681816/"},
  {"label":"Islet expression of the DNA repair enzyme 8-oxoguanosine DNA glycosylase (Ogg1) in human type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC111186/"},
  {"label":"New hypoglycaemic therapies","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9665550/"},
  {"label":"Pharmacogenomic biomarkers","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3850811/"},
  {"label":"Diabetes in old age--changing concepts in the secondary care arena","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9665547/"},
  {"label":"The lung as a route for systemic delivery of therapeutic proteins and peptides","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC59577/"},
  {"label":"Acute bilateral emphysematous pyelonephritis successfully managed by medical therapy alone: a case report and review of the literature","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC116587/"},
  {"label":"Effect of ethanolic extract of Embelia ribes on dyslipidemia in diabetic rats","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2478580/"},
  {"label":"A new spontaneously diabetic non-obese Torii rat strain with severe ocular complications","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2477755/"},
  {"label":"Insulin and the critically ill","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC137452/"},
  {"label":"New Diagnostic Criteria, New Classification of Dm and Modern Therapy Approach","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6195782/"},
  {"label":"Treatment of acute hepatitis C virus infection with interferon-alpha 2b and ribavirin: case report and review of the literature","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC149378/"},
  {"label":"Albert Renold memorial lecture: molecular background of nutritionally induced insulin resistance leading to type 2 diabetes--from animal models to humans","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2478558/"},
  {"label":"Insulin secretion and sensitivity during oral glucose tolerance test in Korean lean elderly women","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3057583/"},
  {"label":"Effect of simvastatin on bone markers in osteopenic women: a placebo-controlled, dose-ranging trial [ISRCTN85429598]","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC79000/"},
  {"label":"Prevalence and risk factors for vaginal Candida colonization in women with type 1 and type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC65518/"},
  {"label":"Obesity and central adiposity in Japanese immigrants: role of the Western dietary pattern","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10681814/"},
  {"label":"Hepatic glucokinase promoter polymorphism is associated with hepatic insulin resistance in Asian Indians","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC29078/"},
  {"label":"Saving the diabetic foot","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9665528/"},
  {"label":"Abstracts from The 8th International Workshop on Lessons from Animal Diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2478556/"},
  {"label":"Pten (phosphatase and tensin homologue gene) haploinsufficiency promotes insulin hypersensitivity","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1781097/"},
  {"label":"Effects of a water-soluble cinnamon extract on body composition and features of the metabolic syndrome in pre-diabetic men and women","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2129164/"},
  {"label":"Mechanisms of action of glucagon-like peptide 1 in the pancreas","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1934514/"},
  {"label":"Non invasive evaluation of liver fibrosis in paediatric patients with nonalcoholic steatohepatitis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4087549/"},
  {"label":"Changes in body composition in women over six years at midlife: ovarian and chronological aging","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2714766/"},
  {"label":"Soy foods have low glycemic and insulin response indices in normal weight subjects","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1780058/"},
  {"label":"Essential role of insulin and insulin-like growth factor 1 receptor signaling in cardiac development and function","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1820447/"},
  {"label":"Relationship between inflammatory markers, metabolic and anthropometric variables in the Caribbean type 2 diabetic patients with and without microvascular complications","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1764741/"},
  {"label":"Leptin: at the crossroads of energy balance and systemic inflammation","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1976277/"},
  {"label":"Transient severe metastatic calcification in acute renal failure","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1805049/"},
  {"label":"Propagation of the cardiac impulse in the diabetic rat heart: reduced conduction reserve","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2075555/"},
  {"label":"Comparison of the efficacy and safety of rosuvastatin 10 mg and atorvastatin 20 mg in high-risk patients with hypercholesterolemia--Prospective study to evaluate the Use of Low doses of the Statins Atorvastatin and Rosuvastatin (PULSAR)","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1779361/"},
  {"label":"Tobacco harm reduction: an alternative cessation strategy for inveterate smokers","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1779270/"},
  {"label":"Ergotism with ischemia in all four extremities: a case report","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2854981/"},
  {"label":"Eikenella corrodens, cause of a vulvar abscess in a diabetic adult","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1791056/"},
  {"label":"Cross species association examination of UCN3 and CRHR2 as potential pharmacological targets for antiobesity drugs","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1762311/"},
  {"label":"Polymorphism in the MHC2TA gene is associated with features of the metabolic syndrome and cardiovascular mortality","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1762368/"},
  {"label":"Restructuring of pancreatic islets and insulin secretion in a postnatal critical window","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1762382/"},
  {"label":"Human resistin is a systemic immune-derived proinflammatory cytokine targeting both leukocytes and adipocytes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1762367/"},
  {"label":"Air pollution and inflammation in type 2 diabetes: a mechanism for susceptibility","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2078522/"},
  {"label":"Effects of the diabetes linked TCF7L2 polymorphism in a representative older population","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1769391/"},
  {"label":"Value of serum glycated albumin and high-sensitivity C-reactive protein levels in the prediction of presence of coronary artery disease in patients with type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1764721/"},
  {"label":"Associations between body mass index and the prevalence of low micronutrient levels among US adults","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1868363/"},
  {"label":"Unsupervised clustering of gene expression data points at hypoxia as possible trigger for metabolic syndrome","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1770922/"},
  {"label":"Clinical presentation and predictors of outcome in patients with severe acute exacerbation of chronic obstructive pulmonary disease requiring admission to intensive care unit","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1764756/"},
  {"label":"Strength training improves muscle quality and insulin sensitivity in Hispanic older adults with type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1752232/"},
  {"label":"Severe combined hyperlipidaemia and retinal lipid infiltration in a patient with Type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1762005/"},
  {"label":"Design of the Dutch Obesity Intervention in Teenagers (NRG-DOiT): systematic development, implementation and evaluation of a school-based intervention aimed at the prevention of excessive weight gain in adolescents","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1769372/"},
  {"label":"ABC of obesity. Obesity--can we turn the tide?","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC1702473/"},
  {"label":"Evaluation of the efficacy and tolerability of miglitol in Chinese patients with type 2 diabetes mellitus inadequately controlled by diet and sulfonylureas","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3048463/"},
  {"label":"Rosiglitazone for type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7389529/"},
  {"label":"Risk of fatal and nonfatal lactic acidosis with metformin use in type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7138050/"},
  {"label":"Health status after treatment for coronary artery disease and type 2 diabetes mellitus in the Bypass Angioplasty Revascularization Investigation 2 Diabetes trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2964421/"},
  {"label":"Economic outcomes of treatment strategies for type 2 diabetes mellitus and coronary artery disease in the Bypass Angioplasty Revascularization Investigation 2 Diabetes trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3403834/"},
  {"label":"Relation of severe coronary artery narrowing to insulin or thiazolidinedione use in patients with type 2 diabetes mellitus (from the Bypass Angioplasty Revascularization Investigation 2 Diabetes Study)","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2756995/"},
  {"label":"Liraglutide vs insulin glargine and placebo in combination with metformin and sulfonylurea therapy in type 2 diabetes mellitus (LEAD-5 met+SU): a randomised controlled trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2744824/"},
  {"label":"Effect of interactions between C peptide levels and insulin treatment on clinical outcomes among patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2670904/"},
  {"label":"The obesity, metabolic syndrome, and type 2 diabetes mellitus pandemic: II. Therapeutic management of atherogenic dyslipidemia","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2909455/"},
  {"label":"Antidiabetic therapy and increased risk of hepatocellular carcinoma in chronic liver disease","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2686909/"},
  {"label":"Dipeptidyl peptidase-4 (DPP-4) inhibitors for type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8985075/"},
  {"label":"Vildagliptin: a new oral treatment for type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2663430/"},
  {"label":"An update on the treatment of type 1 and type 2 diabetes mellitus: focus on insulin detemir, a long-acting human insulin analog","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2882892/"},
  {"label":"Incretins: clinical perspectives, relevance, and applications for the primary care physician in the treatment of patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2996167/"},
  {"label":"T1R and T2R receptors: the modulation of incretin hormones and potential targets for the treatment of type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4535793/"},
  {"label":"Efficacy of berberine in patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2410097/"},
  {"label":"Reduced expression of ATP-binding cassette transporter G1 increases cholesterol accumulation in macrophages of patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2748102/"},
  {"label":"Impact of data from recent clinical trials on strategies for treating patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2828107/"},
  {"label":"Effect of exenatide on heart rate and blood pressure in subjects with type 2 diabetes mellitus: a double-blind, placebo-controlled, randomized pilot study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2823663/"},
  {"label":"Integrating type 2 diabetes mellitus and depression treatment among African Americans: a randomized controlled pilot trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2858776/"},
  {"label":"Effects of combination lipid therapy in type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2879499/"},
  {"label":"Pioglitazone versus glimepiride on coronary artery calcium progression in patients with type 2 diabetes mellitus: a secondary end point of the CHICAGO study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2945383/"},
  {"label":"Cardiovascular disease and intensive glucose control in type 2 diabetes mellitus: moving practice toward evidence-based strategies","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2773745/"},
  {"label":"Effects of pioglitazone and metformin fixed-dose combination therapy on cardiovascular risk markers of inflammation and lipid profile compared with pioglitazone and metformin monotherapy in patients with type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8672983/"},
  {"label":"The Bypass Angioplasty Revascularization Investigation 2 Diabetes randomized trial of different treatment strategies in type 2 diabetes mellitus with stable ischemic heart disease: impact of treatment strategy on cardiac mortality and myocardial infarction","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2830563/"},
  {"label":"Costus spicatus tea failed to improve diabetic progression in C57BLKS/J db/db mice, a model of type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2643842/"},
  {"label":"Emerging treatment options for type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC2997303/"},
  {"label":"The role of peroxisome proliferator-activated receptor γ in pancreatic β cell function and survival: therapeutic implications for the treatment of type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3764483/"},
  {"label":"Effects of daily mechanical horseback riding on insulin sensitivity and resting metabolism in middle-aged type 2 diabetes mellitus patients","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11259141/"},
  {"label":"Low-dose statin therapy improves endothelial function in type 2 diabetic patients with normal serum total cholesterol: a randomized placebo-controlled study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8673240/"},
  {"label":"Differential effects of adiposity on pharmacodynamics of basal insulins NPH, glargine, and detemir in type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3220859/"},
  {"label":"Saxagliptin for the treatment of type 2 diabetes mellitus: assessing cardiovascular data","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3277488/"},
  {"label":"Vitamin D deficiency is associated with type 2 diabetes mellitus in HIV infection","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3366629/"},
  {"label":"Glimepiride: evidence-based facts, trends, and observations (GIFTS). [corrected]","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3448454/"},
  {"label":"Comparative effectiveness of a mindful eating intervention to a diabetes self-management intervention among adults with type 2 diabetes: a pilot study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3485681/"},
  {"label":"Effect of depression on mortality and cardiovascular morbidity in type 2 diabetes mellitus after 3 years follow up. The DIADEMA study protocol","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3495641/"},
  {"label":"Effect of the yellow passion fruit peel flour (Passiflora edulis f. flavicarpa deg.) in insulin sensitivity in type 2 diabetes mellitus patients","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3507806/"},
  {"label":"Persistence of initial oral antidiabetic treatment in patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3560582/"},
  {"label":"Vildagliptin in addition to metformin improves retinal blood flow and erythrocyte deformability in patients with type 2 diabetes mellitus - results from an exploratory study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3637086/"},
  {"label":"Cost-effectiveness of a stepped-care intervention to prevent major depression in patients with type 2 diabetes mellitus and/or coronary heart disease and subthreshold depression: design of a cluster-randomized controlled trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3654943/"},
  {"label":"Choice of therapy in patients with type 2 diabetes inadequately controlled with metformin and a sulphonylurea: a systematic review and mixed-treatment comparison meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3659216/"},
  {"label":"Efficacy and safety of combination therapy with vildagliptin and metformin versus metformin up-titration in Chinese patients with type 2 diabetes mellitus: study design and rationale of the vision study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3766124/"},
  {"label":"Dipeptidyl peptidase-4 inhibitors in type 2 diabetes therapy--focus on alogliptin","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3782406/"},
  {"label":"Correction of metabolic abnormalities in a rodent model of obesity, metabolic syndrome, and type 2 diabetes mellitus by inhibitors of hepatic protein kinase C-ι","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3786325/"},
  {"label":"Role of exercise in the management of diabetes mellitus: the global scenario","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3827454/"},
  {"label":"The proinsulin/insulin (PI/I) ratio is reduced by postprandial targeting therapy in type 2 diabetes mellitus: a small-scale clinical study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3829708/"},
  {"label":"Effects of rosiglitazone on serum paraoxonase activity and metabolic parameters in patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3854442/"},
  {"label":"The dipeptidyl peptidase (DPP)-4 inhibitors for type 2 diabetes mellitus in challenging patient groups","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC3898344/"},
  {"label":"Effects of acupuncture stimulation on blood glucose concentration in the Otsuka Long-Evans Tokushima Fatty (OLETF) rat, an animal model for type-2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4038644/"},
  {"label":"A preliminary evaluation of efficacy and safety of Wharton's jelly mesenchymal stem cell transplantation in patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4055092/"},
  {"label":"Improving the adherence of type 2 diabetes mellitus patients with pharmacy care: a systematic review of randomized controlled trials","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4105396/"},
  {"label":"Study protocol: a randomised placebo-controlled clinical trial to study the effect of vitamin D supplementation on glycaemic control in type 2 Diabetes Mellitus SUNNY trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4107614/"},
  {"label":"Long-term safety and tolerability of saxagliptin add-on therapy in older patients (aged ≥ 65 years) with type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4158996/"},
  {"label":"Influence of testosterone replacement therapy on metabolic disorders in male patients with type 2 diabetes mellitus and androgen deficiency","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4213476/"},
  {"label":"Efficacy and safety of vildagliptin in patients with type 2 diabetes mellitus inadequately controlled with dual combination of metformin and sulphonylurea","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4237555/"},
  {"label":"Role of premixed insulin analogues in the treatment of patients with type 2 diabetes mellitus: a narrative review","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4285786/"},
  {"label":"Effect of patients' risks and preferences on health gains with plasma glucose level lowering in type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4299865/"},
  {"label":"Youth-onset type 2 diabetes mellitus: lessons learned from the TODAY study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4319667/"},
  {"label":"Management of type 2 diabetes mellitus: adherence challenges in environments of low socio-economic status","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4502898/"},
  {"label":"Effects of periodontal therapy on metabolic control in patients with type 2 diabetes mellitus and periodontal disease: a meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4603101/"},
  {"label":"The effect of a novel probiotic on metabolic biomarkers in adults with prediabetes and recently diagnosed type 2 diabetes mellitus: study protocol for a randomized controlled trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5223589/"},
  {"label":"Urinary Metabolomic Profiling in Zucker Diabetic Fatty Rats with Type 2 Diabetes Mellitus Treated with Glimepiride, Metformin, and Their Combination","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6273299/"},
  {"label":"Treatment of Dyslipidemias to Prevent Cardiovascular Disease in Patients with Type 2 Diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5503120/"},
  {"label":"Long-term safety and efficacy of a novel once-weekly oral trelagliptin as monotherapy or in combination with an existing oral antidiabetic drug in patients with type 2 diabetes mellitus: A 52-week open-label, phase 3 study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5009134/"},
  {"label":"Comparison of glycemic control and β-cell function in new onset T2DM patients with PCOS of metformin and saxagliptin monotherapy or combination treatment","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5828487/"},
  {"label":"Efficacy and safety of adding evogliptin versus sitagliptin for metformin-treated patients with type 2 diabetes: A 24-week randomized, controlled trial with open label extension","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5412933/"},
  {"label":"Treatment-dependent and treatment-independent risk factors associated with the risk of diabetes-related events: a retrospective analysis based on 229,042 patients with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4343042/"},
  {"label":"Trends in incidence, prevalence and prescribing in type 2 diabetes mellitus between 2000 and 2013 in primary care: a retrospective cohort study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4735176/"},
  {"label":"Type 2 diabetes mellitus in children and adolescents: a relatively new clinical problem within pediatric practice","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5154306/"},
  {"label":"Effects of activated vitamin D, alfacalcidol, and low-intensity aerobic exercise on osteopenia and muscle atrophy in type 2 diabetes mellitus model rats","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6192580/"},
  {"label":"Effect of sitagliptin on blood glucose control in patients with type 2 diabetes mellitus who are treatment naive or poorly responsive to existing antidiabetic drugs: the JAMP study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5133763/"},
  {"label":"Reduced Glucose Variability With Glucose-Dependent Versus Glucose-Independent Therapies Despite Similar Glucose Control and Hypoglycemia Rates in a Randomized, Controlled Study of Older Patients With Type 2 Diabetes Mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6232729/"},
  {"label":"Efficacy of inhibition of IL-1 in patients with rheumatoid arthritis and type 2 diabetes mellitus: two case reports and review of the literature","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4457168/"},
  {"label":"Blood Glucose Fluctuations in Type 2 Diabetes Patients Treated with Multiple Daily Injections","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4709669/"},
  {"label":"Efficacy and safety of sitagliptin in elderly patients with type 2 diabetes mellitus: A focus on hypoglycemia","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6400164/"},
  {"label":"Learning Effective Treatment Pathways for Type-2 Diabetes from a clinical data warehouse","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5333256/"},
  {"label":"Comparison between sodium-glucose cotransporter 2 inhibitors and pioglitazone as additions to insulin therapy in type 2 diabetes patients: A systematic review with an indirect comparison meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6031497/"},
  {"label":"Patterns of glycaemic control in patients with type 2 diabetes mellitus initiating second-line therapy after metformin monotherapy: Retrospective data for 10 256 individuals from the United Kingdom and Germany","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5813147/"},
  {"label":"Foot reflexology in feet impairment of people with type 2 diabetes mellitus: randomized trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4623722/"},
  {"label":"Triamcinolone acetonide extended-release in patients with osteoarthritis and type 2 diabetes: a randomized, phase 2 study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6256333/"},
  {"label":"The PI3K/AKT pathway in obesity and type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6158718/"},
  {"label":"Safety and efficacy of Momordica charantia Linnaeus in pre-diabetes and type 2 diabetes mellitus patients: a systematic review and meta-analysis protocol","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6238397/"},
  {"label":"Analysis of the effect of seasonal administration on the efficacy of sitagliptin: Subanalysis of the Januvia Multicenter Prospective Trial in Type 2 Diabetes Study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6123028/"},
  {"label":"A study about the relevance of adding acetylsalicylic acid in primary prevention in subjects with type 2 diabetes mellitus: effects on some new emerging biomarkers of cardiovascular risk","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4518654/"},
  {"label":"Targeting hepatic glucose metabolism in the treatment of type 2 diabetes","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5751421/"},
  {"label":"Efficacy, safety, and tolerability of ipragliflozin in Asian patients with type 2 diabetes mellitus and inadequate glycemic control with metformin: Results of a phase 3 randomized, placebo-controlled, double-blind, multicenter trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4847891/"},
  {"label":"Effectiveness and safety of glimepiride and iDPP4, associated with metformin in second line pharmacotherapy of type 2 diabetes mellitus: systematic review and meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5024024/"},
  {"label":"Metformin therapy and risk of colorectal adenomas and colorectal cancer in type 2 diabetes mellitus patients: A systematic review and meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5362542/"},
  {"label":"Efficacy and safety of metformin in the management of type 2 diabetes mellitus in older adults: a systematic review for the development of recommendations to reduce potentially inappropriate prescribing","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5647555/"},
  {"label":"Liraglutide, a glucagon-like peptide-1 analog, increased insulin sensitivity assessed by hyperinsulinemic-euglycemic clamp examination in patients with uncontrolled type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC4398938/"},
  {"label":"Heart Failure in Type 2 Diabetes Mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6447311/"},
  {"label":"Bariatric surgery in individuals with human immunodeficiency virus and type 2 diabetes: a case series","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6509847/"},
  {"label":"Effect of non-surgical periodontal therapy on glycemic control of type 2 diabetes mellitus: a systematic review and Bayesian network meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6685286/"},
  {"label":"Polypharmacy in Type 2 Diabetes Mellitus: Insights from an Internal Medicine Department","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6723949/"},
  {"label":"Long-term survival analysis of patients with non-small cell lung cancer complicated with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7180624/"},
  {"label":"Factors associated with the glucose-lowering efficacy of sitagliptin in Japanese patients with type 2 diabetes mellitus: Pooled analysis of Japanese clinical trials","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7232313/"},
  {"label":"Treatment of Type 2 diabetes with Tianqi Jiangtang Capsule: A systematic review and meta-analysis of randomized controlled trials","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7249865/"},
  {"label":"Treatment of insulin resistance in obesity-associated type 2 diabetes mellitus through adiponectin gene therapy","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7261390/"},
  {"label":"Psychological interventions to improve self-management of type 1 and type 2 diabetes: a systematic review","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7336224/"},
  {"label":"Efficacy of Alternative Medicine in Reducing Hemoglobin A1c (HbA1c) in Type 2 Diabetes Mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7536103/"},
  {"label":"Factors associated with the use of complementary and alternative therapies among patients with hypertension and type 2 diabetes mellitus in Western Jamaica: a cross-sectional study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7568371/"},
  {"label":"Efficacy and safety of metformin and sitagliptin-based dual and triple therapy in elderly Chinese patients with type 2 diabetes: Subgroup analysis of STRATEGY study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7610099/"},
  {"label":"Real World Use of Antidiabetic Drugs in the Years 2011-2017: A Population-Based Study from Southern Italy","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC7765957/"},
  {"label":"Harnessing heterogeneity in type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8035709/"},
  {"label":"Efficacy of mesenchymal stem cell therapy on glucose levels in type 2 diabetes mellitus: A systematic review and meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8089007/"},
  {"label":"Bariatric and Metabolic Endoscopy: A New Paradigm","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8216681/"},
  {"label":"Forty-eight weeks of statin therapy for type 2 diabetes mellitus patients with lower extremity atherosclerotic disease: Comparison of the effects of pitavastatin and atorvastatin on lower femoral total plaque areas","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8264389/"},
  {"label":"Plasma xanthine oxidoreductase activity in Japanese patients with type 2 diabetes across hospitalized treatment","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8354500/"},
  {"label":"Efficacy of once-daily glucagon-like peptide-1 receptor agonist lixisenatide as an add-on treatment to basal insulin in Asian and white adults with type 2 diabetes mellitus: An individual-level pooled analysis of phase III studies","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8354505/"},
  {"label":"Effects of canagliflozin compared with placebo on major adverse cardiovascular and kidney events in patient groups with different baseline levels of HbA(1c), disease duration and treatment intensity: results from the CANVAS Program","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8494676/"},
  {"label":"Simplification of complex insulin regimens using canagliflozin or liraglutide in patients with well-controlled type 2 diabetes: A 24-week randomized controlled trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8504902/"},
  {"label":"Bariatric surgery versus medical treatment in mildly obese patients with type 2 diabetes mellitus in Japan: Propensity score-matched analysis on real-world data","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8756306/"},
  {"label":"Metformin is associated with favorable outcomes in patients with COVID-19 and type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC8973653/"},
  {"label":"[Two Case Reports of Type 2 Diabetes Induced by Immune Checkpoint Inhibitors Combined with Chemotherapy]","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9051303/"},
  {"label":"Improvement of beta-cell function in conjunction with glycemic control after medical nutrition therapy in newly-diagnosed type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9167542/"},
  {"label":"Gut Microbiota and Antidiabetic Drugs: Perspectives of Personalized Treatment in Type 2 Diabetes Mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9194476/"},
  {"label":"Cardiovascular events and atherosclerosis in patients with type 2 diabetes and impaired glucose tolerance: What are the medical treatments to prevent cardiovascular events in such patients?","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9248425/"},
  {"label":"Empagliflozin in the treatment of heart failure and type 2 diabetes mellitus: Evidence from several large clinical trials","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9339419/"},
  {"label":"Clinical course of adolescents with type 2 diabetes mellitus: A nationwide cohort study in Taiwan","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9623510/"},
  {"label":"Unusual Case of Metformin-Associated Lactic Acidosis in Patient with Type 2 Diabetes Mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9679981/"},
  {"label":"The Effects of Cardioprotective Antidiabetic Therapy on Microbiota in Patients with Type 2 Diabetes Mellitus-A Systematic Review","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10138454/"},
  {"label":"Effectiveness of acupuncture as adjunctive therapy in type 2 diabetic: Study protocol for a randomized controlled trial","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10511073/"},
  {"label":"Glucagon-like peptide-1: a new potential regulator for mesenchymal stem cells in the treatment of type 2 diabetes mellitus and its complication","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12090506/"},
  {"label":"PERsonalised Medicine for Intensification of Treatment (PERMIT) in type 2 diabetes mellitus: a target trial emulation from routine data","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC13266498/"},
  {"label":"Diabetes remission in newly diagnosed type 2 diabetes mellitus through short-term continuous subcutaneous insulin infusion intensive therapy combined with low-carbohydrate diet treatment","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11871405/"},
  {"label":"Targeting the gut microbiota and its metabolites for type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10204722/"},
  {"label":"[Obesity and type 2 diabetes mellitus (Update 2026)]","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC13190753/"},
  {"label":"Preoperative glycemic response to a very low-calorie diet predicts long-term type 2 diabetes remission after bariatric surgery","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12711146/"},
  {"label":"Association between lipoprotein(a) and coronary heart disease risk in type 2 diabetes mellitus and evaluation of statin treatment effects","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11918843/"},
  {"label":"All-cause mortality risk following diabetic avoidable hospitalization among older patients with type 2 diabetes mellitus: a nationwide retrospective cohort study in South Korea","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12398047/"},
  {"label":"Evolution of Guideline Recommendations on Insulin Therapy in Type 2 Diabetes Mellitus Over the Last Two Decades: A Narrative Review","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10617785/"},
  {"label":"Research progress in precision medicine for type 2 diabetes based on the GLP-1","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12813692/"},
  {"label":"[Cost-effectiveness of treatment of type 2 diabetes mellitus in México]","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10396055/"},
  {"label":"Impact of non surgical periodontal therapy on glycemic control in individuals with type 2 diabetes mellitus and periodontitis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12296231/"},
  {"label":"Efficacy and Safety of Bromocriptine-QR as an Adjunctive Therapy on Glycemic Control in Subjects with Uncontrolled Type 2 Diabetes Mellitus: A Systematic Review and Meta-analysis","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11163318/"},
  {"label":"Unplanned hospitalization among advanced prostate cancer patients by diabetes status: a population-based study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12404530/"},
  {"label":"New approach to optimize therapy in type 2 diabetes mellitus: the importance of subclassification","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12620229/"},
  {"label":"Comparative evaluation of liraglutide plus metformin combination therapy versus metformin monotherapy in patients with type 2 diabetes mellitus: A retrospective clinical study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12908829/"},
  {"label":"Non-adherence to cardiometabolic medication as assessed by LC-MS/MS in urine and its association with kidney and cardiovascular outcomes in type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11153278/"},
  {"label":"Association of Semaglutide Treatment With Liver Cirrhosis and Hepatocellular Carcinoma in Type 2 Diabetes: A Population-Based Cohort Study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC13243961/"},
  {"label":"Sulfonylurea prescription patterns in elderly patients with type 2 diabetes mellitus: A comprehensive analysis of real-world data from pharmacies in Japan","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11527806/"},
  {"label":"The effect of type 2 diabetes mellitus on the prognosis of osteoporotic vertebral compression fracture with osteoporotic fracture classification after vertebroplasty","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10170769/"},
  {"label":"Systematic review of oral carbohydrate treatment for hypoglycemia in people living with type 2 diabetes mellitus","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12895785/"},
  {"label":"Type 2 Diabetes Mellitus: New Pathogenetic Mechanisms, Treatment and the Most Important Complications","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11817707/"},
  {"label":"Comparison of the efficacy of anti-diabetic medications as add-on to metformin in type 2 diabetes mellitus from a real-world database","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10709883/"},
  {"label":"Dapagliflozin Alone or Combined With Semaglutide: Cardiovascular and Renal Outcomes Among Patients With Type 2 Diabetes Mellitus in a 6-Month Real-World Retrospective Cohort Study in Saudi Arabia","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC13616068/"},
  {"label":"Secondary Erythrocytosis Among Type 2 Diabetes Mellitus Patients With Hypogonadism Using Sodium-Glucose Cotransporter 2 Inhibitors and Testosterone Replacement Therapy","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12132679/"},
  {"label":"Effect of Imeglimin on mitochondrial function in patients with type 2 diabetes mellitus: a prospective cohort study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC12353691/"},
  {"label":"Development of explicit definitions of potentially inappropriate prescriptions for antidiabetic drugs in patients with type 2 diabetes: A multidisciplinary qualitative study","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC11432865/"},
  {"label":"Effect of patient characteristics on the efficacy and safety of imeglimin monotherapy in Japanese patients with type 2 diabetes mellitus: A post-hoc analysis of two randomized, placebo-controlled trials","href":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10445191/"},
];


export default function LinksPage() {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = q
    ? links.filter((link) => link.label.toLowerCase().includes(q))
    : links;

  return (
    <div className="content-page links-page">
      <header className="content-header">
        <span className="eyebrow">WORKSPACE</span>

        <h1>Reference articles</h1>

        <p>Articles from PubMed Central on type 2 diabetes.</p>
      </header>

      <label className="field">
        Search articles

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. metformin, GLP-1, periodontal"
        />
      </label>

      <p className="links-count" role="status">
        {filtered.length === links.length
          ? `${links.length} articles`
          : `${filtered.length} of ${links.length} articles`}
      </p>

      {filtered.length ? (
        <ul className="links-list">
          {filtered.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                <span>{link.label}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="links-empty">No articles match your search.</p>
      )}
    </div>
  );
}