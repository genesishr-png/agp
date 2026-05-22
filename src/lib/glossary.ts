export interface GlossaryItem {
  id: string;
  area: string;
  sigla: string;
  termo: string;
  desc: string;
}

export const GLOSSARIO_DATA: GlossaryItem[] = [
  // --- ADMINISTRATIVO ---
  { id: 'adm_lic', area: 'Administrativo', sigla: 'lic', termo: 'Licitação', desc: 'Processos de compras públicas e contratações do governo.' },
  { id: 'adm_preg', area: 'Administrativo', sigla: 'Preg', termo: 'Pregão', desc: 'Modalidade de licitação para aquisição de bens e serviços comuns.' },
  { id: 'adm_padm', area: 'Administrativo', sigla: 'PADM', termo: 'Processo Administrativo', desc: 'Procedimento administrativo geral em andamento perante órgãos públicos.' },
  { id: 'adm_pad', area: 'Administrativo', sigla: 'PAD', termo: 'Processo Administrativo Disciplinar', desc: 'Instrumento para apurar responsabilidade de servidor por infração praticada no exercício de suas atribuições.' },
  { id: 'adm_pas', area: 'Administrativo', sigla: 'PAS', termo: 'Processo Administrativo Sancionador', desc: 'Procedimento voltado à aplicação de sanções administrativas a particulares ou entidades.' },
  { id: 'adm_par', area: 'Administrativo', sigla: 'PAR', termo: 'Processo Administrativo de Responsabilização', desc: 'Processo para apurar responsabilidade de pessoa jurídica por atos lesivos.' },
  { id: 'adm_prel', area: 'Administrativo', sigla: 'PREL', termo: 'Processo Preliminar', desc: 'Fase inicial de averiguação ou triagem administrativa antes da instauração formal.' },
  { id: 'adm_pep', area: 'Administrativo', sigla: 'PEP', termo: 'Processo Ético', desc: 'Procedimento para apurar infrações aos códigos de ética profissional ou funcional.' },
  { id: 'adm_tce', area: 'Administrativo', sigla: 'TCE', termo: 'Processo Tomada de Contas Especial', desc: 'Procedimento excepcional para apurar danos ao erário e obter ressarcimento.' },
  { id: 'adm_tcer', area: 'Administrativo', sigla: 'TCER', termo: 'Tribunal de Contas (Geral / Estadual)', desc: 'Processos em andamento perante Tribunais de Contas Estaduais ou do Distrito Federal.' },
  { id: 'adm_tcu', area: 'Administrativo', sigla: 'TCU', termo: 'Tribunal de Contas da União', desc: 'Processos relativos ao controle externo da administração federal perante o TCU.' },
  { id: 'adm_pap', area: 'Administrativo', sigla: 'PAP', termo: 'Procedimento Apuratório Preliminar', desc: 'Investigação inicial e sumária de condutas ou irregularidades administrativas.' },
  { id: 'adm_sindi', area: 'Administrativo', sigla: 'sindi', termo: 'Sindicância', desc: 'Procedimento administrativo simplificado focado em apurar a autoria ou materialidade de irregularidades.' },

  // --- TRABALHISTA ---
  { id: 'trab_rt', area: 'Trabalhista', sigla: 'RT', termo: 'Reclamação Trabalhista', desc: 'Ação judicial principal movida pelo trabalhador em face do empregador.' },
  { id: 'trab_consig', area: 'Trabalhista', sigla: 'ACON', termo: 'Ação Consignatória', desc: 'Ação de consignação em pagamento de verbas rescisórias ou chaves da empresa.' },
  { id: 'trab_iafg', area: 'Trabalhista', sigla: 'IAFG', termo: 'Inquérito p/ Apuração de Falta Grave', desc: 'Procedimento especial para rescisão de contrato de funcionário estável.' },
  { id: 'trab_exec', area: 'Trabalhista', sigla: 'EXEC_TRAB', termo: 'Execução Trabalhista', desc: 'Fase processual de cobrança e penhora dos valores homologados em juízo.' },
  { id: 'trab_acordo', area: 'Trabalhista', sigla: 'ACE', termo: 'Acordo Extrajudicial', desc: 'Homologação de transação extrajudicial na Justiça do Trabalho.' },
  { id: 'trab_ms', area: 'Trabalhista', sigla: 'MS_TRAB', termo: 'Mandado de Segurança Trabalhista', desc: 'Ação para proteger direito líquido e certo contra ato de juiz ou autoridade do trabalho.' },

  // --- CÍVEL ---
  { id: 'civ_ind', area: 'Cível', sigla: 'CIV_IND', termo: 'Ação Indenizatória', desc: 'Processo visando reparação civil por danos morais, materiais ou estéticos.' },
  { id: 'civ_cob', area: 'Cível', sigla: 'CIV_COB', termo: 'Ação de Cobrança / Monitória', desc: 'Processos para exigir o pagamento de dívidas ativas sem título executivo direto.' },
  { id: 'civ_exec', area: 'Cível', sigla: 'CIV_EXEC', termo: 'Execução de Título Extrajudicial', desc: 'Ação direta de cobrança fundada em contratos, cheques, notas promissórias, etc.' },
  { id: 'civ_cs', area: 'Cível', sigla: 'CIV_CS', termo: 'Cumprimento de Sentença', desc: 'Fase de cobrança forçada decorrente de uma sentença cível transitada em julgado.' },
  { id: 'civ_fam', area: 'Cível', sigla: 'CIV_FAM', termo: 'Direito de Família (Divórcio/Alimentos)', desc: 'Pastas de ações de alimentos, divórcios, dissolução de união estável ou guarda.' },
  { id: 'civ_suc', area: 'Cível', sigla: 'CIV_SUC', termo: 'Direito de Sucessões (Inventário)', desc: 'Processos judiciais ou extrajudiciais de inventário, partilha e testamentos.' },
  { id: 'civ_poss', area: 'Cível', sigla: 'CIV_POSS', termo: 'Ações Possessórias / Imobiliário', desc: 'Reintegração, manutenção de posse, usucapião e despejos.' },

  // --- CRIMINAL ---
  { id: 'crim_ip', area: 'Criminal', sigla: 'CRIM_IP', termo: 'Inquérito Policial', desc: 'Procedimento investigatório preliminar conduzido pela Polícia Civil ou Federal.' },
  { id: 'crim_ap', area: 'Criminal', sigla: 'CRIM_AP', termo: 'Ação Penal', desc: 'Processo judicial criminal principal (seja denúncia do MP ou queixa-crime privada).' },
  { id: 'crim_aep', area: 'Criminal', sigla: 'CRIM_AEP', termo: 'Execução Penal', desc: 'Acompanhamento do cumprimento de penas impostas (regime aberto, semiaberto, etc.).' },
  { id: 'crim_hc', area: 'Criminal', sigla: 'CRIM_HC', termo: 'Habeas Corpus', desc: 'Ação constitucional para sanar ameaça ou restrição ilegal da liberdade de locomoção.' },
  { id: 'crim_anpp', area: 'Criminal', sigla: 'CRIM_ANPP', termo: 'Acordo de Não Persecução Penal', desc: 'Ajuste celebrado entre o Ministério Público e o investigado antes da ação.' },
  { id: 'crim_med', area: 'Criminal', sigla: 'CRIM_MED', termo: 'Medida Cautelar / Protetiva', desc: 'Prisões preventivas, buscas e apreensões, e medidas de proteção legal.' },

  // --- PREVIDENCIÁRIO ---
  { id: 'prev_adm', area: 'Previdenciário', sigla: 'PAP_REV', termo: 'Proc. Administrativo Previdenciário', desc: 'Requerimentos diretos de benefícios perante o órgão previdenciário (INSS).' },
  { id: 'prev_apos', area: 'Previdenciário', sigla: 'PREV_APOS', termo: 'Ação de Aposentadoria', desc: 'Processo judicial discutindo aposentadoria (por tempo, idade, especial ou híbrida).' },
  { id: 'prev_incap', area: 'Previdenciário', sigla: 'PREV_INCAP', termo: 'Ação de Benefício por Incapacidade', desc: 'Auxílio por incapacidade temporária ou reforma por invalidez permanente.' },
  { id: 'prev_loas', area: 'Previdenciário', sigla: 'PREV_LOAS', termo: 'Ação de BPC / LOAS', desc: 'Processo pleiteando Benefício de Prestação Continuada para idosos ou pessoas com deficiência.' },
  { id: 'prev_rev', area: 'Previdenciário', sigla: 'PREV_REV', termo: 'Revisão de Benefício', desc: 'Ações que buscam recalcular ou reajustar valores de pensões e benefícios já concedidos.' },

  // --- TRIBUTÁRIO ---
  { id: 'trib_ef', area: 'Tributário', sigla: 'TRIB_EF', termo: 'Execução Fiscal', desc: 'Ação movida pela Fazenda Pública para cobrança de débitos fiscais ativos.' },
  { id: 'trib_eef', area: 'Tributário', sigla: 'TRIB_EEF', termo: 'Embargos à Execução Fiscal', desc: 'Ação defensiva do contribuinte devedor para contestar a execução fiscal.' },
  { id: 'trib_aadf', area: 'Tributário', sigla: 'TRIB_AADF', termo: 'Ação Anulatória de Débito Fiscal', desc: 'Processo judicial proposto pelo contribuinte para anular um lançamento tributário.' },
  { id: 'trib_dec', area: 'Tributário', sigla: 'TRIB_DEC', termo: 'Ação Declaratória Tributária', desc: 'Ação preventiva para afastar a incidência de determinado tributo ilegal.' },
  { id: 'trib_ms', area: 'Tributário', sigla: 'TRIB_MS', termo: 'Mandado de Segurança Tributário', desc: 'Medida rápida para resguardar direitos contra abusos da autoridade fiscal.' },
];
