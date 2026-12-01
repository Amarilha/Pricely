"use client"

import type React from "react"
import { useState, useCallback, useMemo, useEffect, useRef } from "react"
import { toast } from "sonner"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup } from "@/components/ui/select"
import {
  Plus,
  Trash2,
  Calculator,
  Download,
  FileText,
  DollarSign,
  TrendingUp,
  HelpCircle,
  Info,
  Building,
  Users,
  Package,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ThemeToggle } from "@/components/calculadora-01/theme-toggle"
import { BoletoGenerator } from "@/components/calculadora-01/boleto-generator"
import { PaymentMethodSelector } from "@/components/calculadora-01/payment-method-selector"
import { stateAuth, apiFetch } from "@/app/src/services/estadoAuth"
import { calcularPreco, MARGEM_MAXIMA } from "@/app/src/services/preco"
import { aliquotaSimples, LIMITE_MEI, LIMITE_SIMPLES, FATOR_R_MINIMO } from "@/app/src/services/simples"
import { TIPOS_SERVICO } from "@/app/src/services/perfil"
import { DateRangeSelector } from "@/components/calculadora-01/calendario"
import OrcamentoDetalhado from "@/components/calculadora/OrcamentoDetalhado"
import { Checkbox } from "@/components/ui/checkbox";
import { MaoDeObra } from "@/components/mao-de-obra";
import { diasUteisMediosPorMes } from "@/lib/utils";
//import { DateRangeSelector} from "@/components/calculadora-01/DateRangeSelector";




// "Salário", "salario", "Pró-labore", "pro labore"...: compara sem acento, hífen nem maiúscula.
const ehSalario = (descricao: string) =>
  /salario|pro ?labore/.test(descricao.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/-/g, " ").toLowerCase())

const novoNumeroOrdem = () => `OS-${Date.now().toString().slice(-6)}`

interface ServiceItem {
  id: string
  quantidade: number
  descricao: string
  precoUnitario: number
  totalItem: number
}

interface FixedCost {
  id: string
  descricao: string
  valor: number
}

interface VariableCost {
  id: string
  categoria: string
  descricao: string
  valor: number
  unidade: string
  quantidade:number
  observacoes: string
  pessoas?: number
  horas?: number
  valorHora?: number
}

interface Company {
  id_company: string
  id_user: string;
  nome: string
  cnpj: string
  endereco_rua: string
  endereco_numero: string
  endereco_cidade: string
  endereco_estado: string
  endereco_cep: string
  telefone: string
  email: string
  logoChar: string
  created_at?: string
  updated_at?: string
}

interface Client {
  id_client: string
  nome: string
  cpf: string
  cnpj: string
  telefone: string
  email: string
  endereco_rua: string
  endereco_numero: string
  endereco_cidade: string
  endereco_estado: string
  endereco_cep: string
  observacoes: string
}

interface QuoteData {
  empresaSelecionada: string
  empresa: Company
  clienteSelecionado: string
  cliente: Client
  numeroOrdem: string
  data: string
  dataEntrega: string
  descricaoServico: string
  enderecoCobranca: string
  localPrestacao: {
    nome: string
    tipoDocumento: string
    documento: string
    endereco: {
      rua: string
      numero: string
      cidade: string
      estado: string
    }
  }
  horasTrabalhadasMes: number
  custosFixos: FixedCost[]
  custosVariaveis: VariableCost[]
  margemLucro: number
  impostos: number
  // Perfil tributário (ME): define a alíquota efetiva do Simples. Opcionais porque dados antigos do localStorage não têm.
  anexo?: string
  rbt12?: number
  folha12?: number
  taxasPct?: number
  regime?: 'MEI' | 'ME'
  // Parte do tempo vai para vendas, administração e retrabalho, que ninguém paga: o custo fixo é dividido só pelas horas cobradas.
  pctFaturavel?: number
  // Mão de obra escolhida e horas do projeto: se sumirem ao recarregar, o orçamento sai sem o salário, sem aviso.
  maoDeObraHora?: number
  maoDeObraNome?: string
  duracaoProjeto?: number
  // Horas por dia da equipe e dias trabalhados: vêm do perfil e precisam sobreviver ao recarregar (senão o custo/hora muda sozinho).
  horasDia?: number
  diasTrabalho?: typeof DIAS_PADRAO
  // Preço que o concorrente cobra pelo mesmo serviço (opcional): compara com o mínimo e o ideal.
  precoMercado?: number
  totalHours: number
  incluirSalarios: boolean
  itens: ServiceItem[]
  formaPagamento: string
  desconto: number
  acrescimos: number
  condicoesPersonalizadas: string
}

const TooltipHelper = ({ content, children }: { content: string; children: React.ReactNode }) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex items-center gap-1 cursor-help">
          {children}
          <HelpCircle className="h-4 w-4 mb-4 text-gray-400" />
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p>{content}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
)

const formatarMoeda = (valor: number) => {
  if (!valor || isNaN(valor) || !isFinite(valor)) return "R$ 0,00"
  try {
    return valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
    })
  } catch (error) {
    return `R$ ${valor.toFixed(2).replace(".", ",")}`
  }
};

interface CurrencyInputProps {
  id: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
}

const CurrencyInput: React.FC<CurrencyInputProps> = ({ id, value, onChange, disabled, className, placeholder }) => {
  const [displayValue, setDisplayValue] = useState(() => formatarMoeda(value));

  useEffect(() => {
    // Update display value only if the input is not focused
    // to avoid disrupting user typing.
    if (document.activeElement?.id !== id) {
      setDisplayValue(formatarMoeda(value));
    }
  }, [value, id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const numericValue = inputValue.replace(/\D/g, '');
    
    // Update the parent component with the raw number value
    const numberValue = Number(numericValue) / 100;
    onChange(numberValue);

    // Update the display value with the formatted string
    const formattedValue = formatarMoeda(numberValue);
    setDisplayValue(formattedValue);
  };

  return (
    <Input
      id={id}
      type="text"
      placeholder={placeholder}
      className={className}
      value={displayValue}
      onChange={handleChange}
      disabled={disabled}
    />
  );
};

const formatInteger = (value: number | string): string => {
  const num = String(value).replace(/\D/g, '');
  if (num === '') return '0';
  return new Intl.NumberFormat('pt-BR').format(parseInt(num, 10));
};

interface NumberInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  min?: number;
  max?: number;
}

const NumberInput: React.FC<NumberInputProps> = ({ value, onChange, ...props }) => {
  const [displayValue, setDisplayValue] = useState(() => formatInteger(value));

  useEffect(() => {
    if (String(value).replace(/\D/g, '') !== displayValue.replace(/\D/g, '')) {
      setDisplayValue(formatInteger(value));
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const numberValue = Number(rawValue);

    if (!isNaN(numberValue)) {
      if (props.max && numberValue > props.max) {
        onChange(props.max);
        setDisplayValue(formatInteger(props.max));
      } else {
        onChange(numberValue);
        setDisplayValue(formatInteger(rawValue));
      }
    } else if (rawValue === '') {
      onChange(0);
      setDisplayValue('0');
    }
  };

  return (
    <Input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      {...props}
    />
  );
};


import { DateRangeProvider, useDateRange } from "@/components/calculadora-01/data-context";

const DIAS_PADRAO = { segunda: true, terca: true, quarta: true, quinta: true, sexta: true, sabado: false, domingo: false }
const PERFIL_PADRAO = { regime: 'ME' as const, anexo: 'III', rbt12: 0, folha12: 0, taxasPct: 0, pctFaturavel: 70, margemLucro: 30, horasDia: 8, diasTrabalho: DIAS_PADRAO }
// O perfil guarda só quantos dias por semana: 5 = segunda a sexta, 6 = até sábado, 7 = todos.
const diasDaSemana = (n: number) => Object.fromEntries(Object.keys(DIAS_PADRAO).map((d, i) => [d, i < n])) as typeof DIAS_PADRAO

function ServiceQuoteGeneratorContent() {
  const { dateRange } = useDateRange();

  const [empresasCadastradas, setEmpresasCadastradas] = useState<Company[]>([])
  const [clientesCadastrados, setClientesCadastrados] = useState<Client[]>([])
  const [showNewCompanyDialog, setShowNewCompanyDialog] = useState(false)
  const [showNewClientDialog, setShowNewClientDialog] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [daysPerMonth, setDaysPerMonth] = useState(22);
  const [totalHoursMonth, setTotalHoursMonth] = useState(176);

  const [formDataEmpresas, setFormDataEmpresas] = useState({
    name: '',
    cnpj: '',
    email: '',
    phone: '',
    street: '',
    number: '',
    neighborhood: '',
    city: '',
    state: '',
    cep: ''
  })
  const [personType, setPersonType] = useState<'fisica' | 'juridica'>('fisica');
  const [formErrorsEmpresas, setFormErrorsEmpresas] = useState<Partial<typeof formDataEmpresas>>({});
  const [formErrorsClient, setFormErrorsClient] = useState<Partial<typeof formDataClient>>({});
  const [companyCities, setCompanyCities] = useState<{ id: number; nome: string }[]>([]);
  const [isCompanyCitiesLoading, setIsCompanyCitiesLoading] = useState(false);
  const [clientCities, setClientCities] = useState<{ id: number; nome: string }[]>([]);
  const [isClientCitiesLoading, setIsClientCitiesLoading] = useState(false);
  const [formDataClient, setFormDataClient] = useState<Omit<Client, 'id_client'> & { cnpj?: string }>({
    nome: '',
    cpf: '',
    cnpj: '',
    telefone: '',
    email: '',
    endereco_rua: '',
    endereco_numero: '',
    endereco_cidade: '',
    endereco_estado: '',
    endereco_cep: '',
    observacoes: '',
  });

  const [dados, setDados] = useState<QuoteData>({
    empresaSelecionada: '',
    empresa: {
      id_company: '',
      id_user: '',
      nome: '',
      cnpj: '',
      endereco_rua: '',
      endereco_numero: '',
      endereco_cidade: '',
      endereco_estado: '',
      endereco_cep: '',
      telefone: '',
      email: '',
      logoChar: '',
    },
    clienteSelecionado: '',
    cliente: {
      id_client: '',
      nome: '',
      cpf: '',
      cnpj: '',
      telefone: '',
      email: '',
      endereco_rua: '',
      endereco_numero: '',
      endereco_cidade: '',
      endereco_estado: '',
      endereco_cep: '',
      observacoes: '',
    },
    numeroOrdem: '', // gerado no navegador (useEffect abaixo): Date.now() aqui dava erro de hidratação
    data: new Date().toLocaleDateString('sv-SE'), // AAAA-MM-DD no fuso local (toISOString é UTC: à noite virava o dia seguinte)
    dataEntrega: '',
    descricaoServico: '',
    enderecoCobranca: '',
    localPrestacao: {
      nome: '',
      tipoDocumento: 'CPF',
      documento: '',
      endereco: { rua: '', numero: '', cidade: '', estado: '' },
    },
    horasTrabalhadasMes: 0,
    totalHours: 0,
    custosFixos: [
      { id: '1', descricao: 'Aluguel/Financiamento', valor: 0 },
      { id: '2', descricao: 'Internet/Telefone', valor: 0 },
    ],
    custosVariaveis: [],
    margemLucro: 30,
    impostos: 0,
    anexo: 'III',
    rbt12: 0,
    folha12: 0,
    taxasPct: 0,
    incluirSalarios: true,
    itens: [],
    formaPagamento: '',
    desconto: 0,
    acrescimos: 0,
    condicoesPersonalizadas: '',
  });

  // Ficam dentro de `dados` para sobreviver ao recarregar a página (localStorage) e irem junto no orçamento salvo.
  const regimeTributario = dados.regime ?? 'ME'
  const setRegimeTributario = (regime: 'MEI' | 'ME') => setDados((prev) => ({ ...prev, regime }))
  const pctFaturavel = dados.pctFaturavel ?? 70
  const setPctFaturavel = (pct: number) => setDados((prev) => ({ ...prev, pctFaturavel: pct }))
  const maoDeObraHora = dados.maoDeObraHora ?? 0
  const duracaoProjeto = dados.duracaoProjeto ?? 40
  // Mesmo valor devolve o mesmo objeto: o calendário avisa a cada render, e um objeto novo aqui fazia um loop infinito.
  const setDuracaoProjeto = (horas: number) => setDados((prev) => (prev.duracaoProjeto === horas ? prev : { ...prev, duracaoProjeto: horas }))
  const fixedCostsHoursPerDay = dados.horasDia ?? 8
  const setFixedCostsHoursPerDay = (horas: number) => setDados((prev) => ({ ...prev, horasDia: horas }))
  const workDays = dados.diasTrabalho ?? DIAS_PADRAO
  const setWorkDays = (f: (prev: typeof DIAS_PADRAO) => typeof DIAS_PADRAO) =>
    setDados((prev) => ({ ...prev, diasTrabalho: f(prev.diasTrabalho ?? DIAS_PADRAO) }))

  // Carrega o rascunho e só depois grava: o estado inicial (valores padrão) nunca sobrescreve o rascunho.
  // Sem isso, no modo estrito do React (dev) o 2º carregamento lia o rascunho já trocado pelos padrões.
  const dadosIniciais = useRef(dados);
  useEffect(() => {
    const saved = localStorage.getItem('calculadoraDados');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Rascunho de outro dia abre com a data de hoje: senão o PDF sai "emitido" no dia em que ele foi começado.
        setDados((prev) => ({ ...prev, ...parsed, data: new Date().toLocaleDateString('sv-SE') }));
      } catch (error) {
        console.error('Erro ao carregar dados do localStorage:', error);
      }
    }
  }, []);

  useEffect(() => {
    if (dados === dadosIniciais.current) return;
    localStorage.setItem('calculadoraDados', JSON.stringify(dados));
  }, [dados]);

  useEffect(() => {
    const daysPerMonthValue = diasUteisMediosPorMes(workDays);
    const totalHoursMonthValue = parseFloat((fixedCostsHoursPerDay * daysPerMonthValue * pctFaturavel / 100).toFixed(1));

    setDaysPerMonth(daysPerMonthValue);
    setTotalHoursMonth(totalHoursMonthValue);
  }, [workDays, fixedCostsHoursPerDay, pctFaturavel]);

  useEffect(() => {
    if (formDataEmpresas.state) {
      setIsCompanyCitiesLoading(true);
      fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${formDataEmpresas.state}/municipios`)
        .then(response => response.json())
        .then(data => {
          setCompanyCities(data);
        })
        .catch(error => console.error('Error fetching company cities:', error))
        .finally(() => setIsCompanyCitiesLoading(false));
    }
  }, [formDataEmpresas.state]);

  useEffect(() => {
    if (formDataClient.endereco_estado) {
      setIsClientCitiesLoading(true);
      fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${formDataClient.endereco_estado}/municipios`)
        .then(response => response.json())
        .then(data => {
          setClientCities(data);
        })
        .catch(error => console.error('Error fetching client cities:', error))
        .finally(() => setIsClientCitiesLoading(false));
    }
  }, [formDataClient.endereco_estado]);

  const [salarioDesejado, setSalarioDesejado] = useState(5000);
  const [valorHora, setValorHora] = useState(0);
  const [selectedDays, setSelectedDays] = useState([false, true, true, true, true, true, false]); // Mon-Fri
  const [hoursPerDay, setHoursPerDay] = useState(8);

  useEffect(() => {
    const weeklyHours = selectedDays.filter(Boolean).length * hoursPerDay;
    const monthlyHours = weeklyHours * 4; // 4 weeks per month
    if (monthlyHours > 0) {
      setValorHora(salarioDesejado / monthlyHours);
    } else {
      setValorHora(0);
    }
  }, [salarioDesejado, selectedDays, hoursPerDay]);

  const valorTotalProjeto = useMemo(() => {
    return valorHora * duracaoProjeto;
  }, [valorHora, duracaoProjeto]);

  const handleDateChange = (details: {
    startDate: Date | null;
    endDate: Date | null;
    totalHours: number;
    selectedDays: boolean[];
    dailyHours: number;
  }) => {
    if (details.totalHours > 0) {
      setDuracaoProjeto(details.totalHours);
    }
    setSelectedDays(details.selectedDays);
    setHoursPerDay(details.dailyHours);
  };

  const handleCepBlur = async (cep: string, formType: 'company' | 'client') => {
    const cleanedCep = cep.replace(/\D/g, '');
    if (cleanedCep.length !== 8) {
      return;
    }

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanedCep}/json/`);
      if (!response.ok) {
        throw new Error('CEP não encontrado');
      }
      const data = await response.json();
      if (data.erro) {
        throw new Error('CEP inválido');
      }

      if (formType === 'company') {
        setFormDataEmpresas(prev => ({
          ...prev,
          street: data.logradouro,
          neighborhood: data.bairro,
          city: data.localidade,
          state: data.uf,
        }));
      } else {
        setFormDataClient(prev => ({
          ...prev,
          endereco_rua: data.logradouro,
          endereco_cidade: data.localidade,
          endereco_estado: data.uf,
        }));
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
      // Optionally, set an error state to show in the UI
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target
    setFormDataEmpresas(prev => ({
      ...prev,
      [id.replace('company-', '')]: value
    }))
  }

  //ler o BD
  const fetchEmpresas = async () => {
    try {
      const userId = await stateAuth();
      setLoading(true)
      const response = await apiFetch('/dashboard/api/empresas',{
        headers: {
        }
      });
      if (!response.ok) {
        throw new Error(`Erro na API: ${response.statusText}`)
      }
      const data: Company[] = await response.json()
      setEmpresasCadastradas(data)
    } catch (err) {
      console.error('Erro ao buscar empresas:', err)
      setError('Falha ao carregar empresas.')
    } finally {
      setLoading(false)
    }
  }

  //fetchEmpresas
  useEffect(() => { 
    fetchEmpresas()
  }, [])

  //cadastro de empresas
  const validateCompanyForm = () => {
    const errors: Partial<typeof formDataEmpresas> = {};
    if (!formDataEmpresas.name.trim()) {
      errors.name = 'O nome da empresa é obrigatório.';
    }
    if (!formDataEmpresas.email.trim()) {
      errors.email = 'O email é obrigatório.';
    } else if (!/\S+@\S+\.\S+/.test(formDataEmpresas.email)) {
      errors.email = 'O formato do email é inválido.';
    }
    const cleanedCnpj = formDataEmpresas.cnpj.replace(/\D/g, '');
    if (cleanedCnpj.length !== 14) {
      errors.cnpj = 'O CNPJ deve conter 14 dígitos.';
    }
    const cleanedPhone = formDataEmpresas.phone.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      errors.phone = 'O telefone deve ter no mínimo 10 dígitos.';
    }
    return errors;
  };

  const validateClientForm = () => {
    const errors: Partial<typeof formDataClient> = {};
    if (!formDataClient.nome.trim()) {
      errors.nome = 'O nome do cliente é obrigatório.';
    }
    if (!formDataClient.email.trim()) {
      errors.email = 'O email é obrigatório.';
    } else if (!/\S+@\S+\.\S+/.test(formDataClient.email)) {
      errors.email = 'O formato do email é inválido.';
    }
    const cleanedPhone = formDataClient.telefone.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      errors.telefone = 'O telefone deve ter no mínimo 10 dígitos.';
    }
    if (personType === 'fisica') {
      const cleanedCpf = formDataClient.cpf.replace(/\D/g, '');
      if (cleanedCpf.length !== 11) {
        errors.cpf = 'O CPF deve conter 11 dígitos.';
      }
    } else {
      const cleanedCnpj = (formDataClient.cnpj || '').replace(/\D/g, '');
      if (cleanedCnpj.length !== 14) {
        errors.cnpj = 'O CNPJ deve conter 14 dígitos.';
      }
    }
    return errors;
  };

  const handleSaveEmpresas = async () => {
    const validationErrors = validateCompanyForm();
    setFormErrorsEmpresas(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setError("Por favor, corrija os erros no formulário.");
      return;
    }
    setError(null);

    try {
      setIsLoading(true);
      const userId = await stateAuth();
      if (!userId) {
        throw new Error('Usuário não autenticado');
      }

      const cleanedCnpj = formDataEmpresas.cnpj.replace(/\D/g, '');
      const cleanedCep = formDataEmpresas.cep.replace(/\D/g,'');
      const cleanedTelefone = formDataEmpresas.phone.replace(/\D/g, '');

      const response = await apiFetch('/dashboard/api/empresas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id_user: userId,
          nome: formDataEmpresas.name,
          cnpj: cleanedCnpj,
          endereco_rua: formDataEmpresas.street,
          endereco_numero: formDataEmpresas.number,
          endereco_bairro: formDataEmpresas.neighborhood,
          endereco_cidade: formDataEmpresas.city,
          endereco_estado: formDataEmpresas.state,
          endereco_cep: cleanedCep,
          telefone: cleanedTelefone,
          email: formDataEmpresas.email,
          logoChar: '' // Add default or dynamic logoChar if needed
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Falha ao salvar empresa');
      }

      const newCompany: Company = await response.json();
    setEmpresasCadastradas(prev => [...prev, newCompany]);

    // Limpar os campos do formulário
    setFormDataEmpresas({
      name: '',
      cnpj: '',
      email: '',
      phone: '',
      street: '',
      number: '',
      neighborhood: '',
      city: '',
      state: '',
      cep: '',
    });
     
      setShowNewCompanyDialog(false)
    } catch (err) {
      console.error('Erro ao salvar empresa:', err);
      setError('Falha ao salvar empresa.');
    } finally {
      setIsLoading(false);
    }
  };

    // Company selection
  // --- Funções para manipulação de estado (Exemplo para seleção de empresa) ---
  const selecionarEmpresa = useCallback(
    (empresaId: string, silencioso = false) => {
      const empresa = empresasCadastradas.find((e) => e.id_company === empresaId)
      if (empresa) {
        // Os custos fixos cadastrados em Empresas são a fonte única (a mesma do ponto de equilíbrio na Home).
        const cadastrados = ((empresa as any).custosFixos ?? []).map((c: any) => ({
          id: c.id_custo_fixo,
          descricao: c.descricao,
          valor: Number(c.valor) || 0,
        }))
        setDados((prev) => ({
          ...prev,
          empresaSelecionada: empresaId,
          empresa: empresa,
          custosFixos: cadastrados,
        }))
        // Perfil financeiro da empresa (se existir) preenche impostos, taxas e horas: o usuário não redigita nada.
        apiFetch(`/dashboard/api/empresas/${empresaId}/perfil`)
          .then((r) => (r.ok ? r.json() : null))
          .then((r) => {
            if (!r?.existe) {
              setDados((prev) => (prev.empresaSelecionada === empresaId ? { ...prev, ...PERFIL_PADRAO } : prev))
              return
            }
            const p = r.perfil
            setDados((prev) => prev.empresaSelecionada !== empresaId ? prev : ({
              ...prev,
              regime: p.regime,
              anexo: TIPOS_SERVICO[p.tipoServico as keyof typeof TIPOS_SERVICO]?.anexo ?? prev.anexo,
              rbt12: p.rbt12,
              folha12: (p.proLabore + p.salarios) * 12,
              taxasPct: p.taxasPct + p.comissaoPct + p.inadimplenciaPct + p.reservaPct,
              pctFaturavel: p.pctFaturavel,
              margemLucro: Math.round(p.margemPct),
              horasDia: p.horasDia * (p.pessoas ?? 1), // horas da equipe, não de uma pessoa
              diasTrabalho: diasDaSemana(p.diasSemana),
            }))
            if (!silencioso) toast.success("Dados do Perfil Financeiro aplicados.")
          })
          .catch(() => {})
      }
    },
    [empresasCadastradas], // Dependência: recalcula se a lista de empresas mudar
  )

  // Ao abrir, reaplica uma vez o perfil e os custos da empresa do rascunho: se mudaram no Perfil, a calculadora acompanha.
  const perfilReaplicado = useRef(false)
  useEffect(() => {
    if (perfilReaplicado.current || !dados.empresaSelecionada || !empresasCadastradas.length) return
    perfilReaplicado.current = true
    selecionarEmpresa(dados.empresaSelecionada, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresasCadastradas, dados.empresaSelecionada])

  //Cancel Empresas
  const handleCancelEmpresas = () => {
    setFormDataEmpresas({
      name: '',
      cnpj: '',
      email: '',
      phone: '',
      street: '',
      number: '',
      neighborhood: '',
      city: '',
      state: '',
      cep: ''
    })
    setShowNewCompanyDialog(false)
  }

  //fetchClient
  useEffect(() => {
    const fetchClient = async () => {
      try {
        const userId = await stateAuth();
        setLoading(true)
        const response = await apiFetch('/dashboard/api/client',{
          headers:{
          }
        });
        if (!response.ok) {
          throw new Error(`Erro na API: ${response.statusText}`)
        }
        const data: Client[] = await response.json()
        setClientesCadastrados(data)
      } catch (err) {
        console.error('Erro ao buscar clientes:', err)
        setError('Falha ao carregar clientes.')
      } finally {
        setLoading(false)
      }
    }

    fetchClient()
  }, [])

  // Nova função para salvar cliente
  const handleSaveClient = async () => {
    const validationErrors = validateClientForm();
    setFormErrorsClient(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setError("Por favor, corrija os erros no formulário.");
      return;
    }
    setError(null);

      try {
        setIsLoading(true);
        const userId = await stateAuth();
        if (!userId) {
          throw new Error('Usuário não autenticado');
        }

        const cleanedTelefone = formDataClient.telefone.replace(/\D/g, '');
        
        

        

        
          const cpf = formDataClient.cpf.replace(/\D/g, '');
        
          const cnpj = (formDataClient.cnpj || '').replace(/\D/g, '');
          
          

        const response = await apiFetch('/dashboard/api/client', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id_user: userId,
            nome: formDataClient.nome,
            cpf: cpf,
            cnpj: cnpj,
            telefone: cleanedTelefone,
            email: formDataClient.email,
            endereco_rua: formDataClient.endereco_rua,
            endereco_numero: formDataClient.endereco_numero,
            endereco_cidade: formDataClient.endereco_cidade,
            endereco_estado: formDataClient.endereco_estado,
            endereco_cep: formDataClient.endereco_cep.replace(/\D/g, ''),
            observacoes: formDataClient.observacoes,
          }),
        });
  
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Falha ao salvar client');
        }
  
        const newClient: Client = await response.json()
        setClientesCadastrados(prev => [...prev, newClient])
        setFormDataClient({
          nome: '',
          cpf: '',
          cnpj: '',
          telefone: '',
          email: '',
          endereco_rua: '',
          endereco_numero: '',
          endereco_cidade: '',
          endereco_estado: '',
          endereco_cep: '',
          observacoes: '',
        })
        setShowNewClientDialog(false)
      } catch (err) {
        console.error('Erro ao salvar cliente:', err)
        setError('Falha ao salvar cliente.')
      }finally {
        setIsLoading(false);
      }
  };

  // Client selection
  const selecionarCliente = useCallback(
    (clienteId: string) => {
      const cliente = clientesCadastrados.find((c) => c.id_client === clienteId)
      if (cliente) {
        setDados((prev) => ({
          ...prev,
          clienteSelecionado: clienteId,
          cliente: cliente,
        }))
      }
    },
    [clientesCadastrados],
  )

  const handleCancelCliente = () => {
    setFormDataClient({
      nome: '',
      cpf: '',
      cnpj: '',
      telefone: '',
      email: '',
      endereco_rua: '',
      endereco_numero: '',
      endereco_cidade: '',
      endereco_estado: '',
      endereco_cep: '',
      observacoes: '',
    });
    setFormErrorsClient({});
    setShowNewClientDialog(false)
  }

  const handleWorkDayChange = (day: keyof typeof workDays) => {
    setWorkDays((prev) => ({
      ...prev,
      [day]: !prev[day],
    }));
  };

  const handleChangeClient = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    
    // Mapeamento dos IDs para os nomes no estado
    const fieldMap: Record<string, string> = {
      'client-name': 'nome',
      'client-cpf': 'cpf',
      'client-cnpj': 'cnpj',
      'client-email': 'email',
      'client-phone': 'telefone',
      'client-street': 'endereco_rua',
      'client-number': 'endereco_numero',
      'client-city': 'endereco_cidade',
      'client-state': 'endereco_estado',
      'client-cep': 'endereco_cep',
      'client-notes': 'observacoes'
    };
  
    const fieldName = fieldMap[id] || id.replace('client-', '');
    
    setFormDataClient(prev => ({
      ...prev,
      [fieldName]: value
    }));
  }

  // Fixed Costs Management
  const adicionarCustoFixo = useCallback(() => {
    const novoId = Date.now().toString()
    setDados((prev) => ({
      ...prev,
      custosFixos: [...prev.custosFixos, { id: novoId, descricao: "", valor: 0 }],
    }))
  }, [])

  const removerCustoFixo = useCallback((id: string) => {
    setDados((prev) => ({
      ...prev,
      custosFixos: prev.custosFixos.filter((custo) => custo.id !== id),
    }))
  }, [])

  const atualizarCustoFixo = useCallback((id: string, campo: "descricao" | "valor", valor: any) => {
    setDados((prev) => ({
      ...prev,
      custosFixos: prev.custosFixos.map((custo) => (custo.id === id ? { ...custo, [campo]: valor } : custo)),
    }))
  }, [])

  // Variable Costs Management
  const adicionarCustoVariavel = useCallback(() => {
    const novoId = Date.now().toString()
    setDados((prev) => ({
      ...prev,
      custosVariaveis: [
        ...prev.custosVariaveis,
        {
          id: novoId,
          categoria: "Material",
          descricao: "",
          valor: 0,
          quantidade: 0,
          unidade: "unidade",
          observacoes: "",
        },
      ],
    }))
  }, [])

  const removerCustoVariavel = useCallback((id: string) => {
    setDados((prev) => ({
      ...prev,
      custosVariaveis: prev.custosVariaveis.filter((custo) => custo.id !== id),
    }))
  }, [])

  const atualizarCustoVariavel = useCallback((id: string, campo: keyof VariableCost, valor: any) => {
    setDados((prev) => ({
      ...prev,
      custosVariaveis: prev.custosVariaveis.map((custo) => {
        if (custo.id !== id) {
          return custo;
        }

        const custoAtualizado = { ...custo, [campo]: valor };

        if (campo === 'categoria') {
          if (valor === 'Equipe') {
            custoAtualizado.pessoas = custoAtualizado.pessoas || 1;
            custoAtualizado.horas = custoAtualizado.horas || 1;
            custoAtualizado.valorHora = custoAtualizado.valorHora || 0;
            custoAtualizado.unidade = 'equipe';
            custoAtualizado.quantidade = 1;
          } else {
            custoAtualizado.unidade = 'unidade';
            custoAtualizado.quantidade = 0;
            delete custoAtualizado.pessoas;
            delete custoAtualizado.horas;
            delete custoAtualizado.valorHora;
          }
        }

        if (custoAtualizado.categoria === 'Equipe') {
          const pessoas = Number(custoAtualizado.pessoas || 0);
          const horas = Number(custoAtualizado.horas || 0);
          const valorHora = Number(custoAtualizado.valorHora || 0);
          custoAtualizado.valor = pessoas * horas * valorHora;
          custoAtualizado.quantidade = 1;
        }

        return custoAtualizado;
      }),
    }));
  }, [])

  // Service Items Management
  const adicionarItem = useCallback(() => {
    const novoId = Date.now().toString()
    setDados((prev) => ({
      ...prev,
      itens: [...prev.itens, { id: novoId, quantidade: 1, descricao: "", precoUnitario: 0, totalItem: 0 }],
    }))
  }, [])

  const removerItem = useCallback((id: string) => {
    setDados((prev) => ({
      ...prev,
      itens: prev.itens.filter((item) => item.id !== id),
    }))
  }, [])

  const atualizarItem = useCallback((id: string, campo: keyof ServiceItem, valor: any) => {
    setDados((prev) => {
      const novosItens = prev.itens.map((item) => {
        if (item.id === id) {
          const itemAtualizado = { ...item, [campo]: valor }
          if (campo === "quantidade" || campo === "precoUnitario") {
            itemAtualizado.totalItem = itemAtualizado.quantidade * itemAtualizado.precoUnitario
          }
          return itemAtualizado
        }
        return item
      })
      return { ...prev, itens: novosItens }
    })
  }, [])

  const handleRegimeTributarioChange = useCallback((value: "MEI" | "ME") => {
    setRegimeTributario(value)
  }, [])

  // MEI não paga imposto por venda (o DAS é mensal e entra nos custos fixos); ME usa a alíquota efetiva do Simples.
  const simples = useMemo(
    () => aliquotaSimples({ anexo: dados.anexo, rbt12: dados.rbt12, folha12: dados.folha12 }),
    [dados.anexo, dados.rbt12, dados.folha12],
  )
  const impostoPct = regimeTributario === 'MEI' ? 0 : simples.aliquota
  useEffect(() => {
    setDados((prev) => (prev.impostos === impostoPct ? prev : { ...prev, impostos: impostoPct }))
  }, [impostoPct])

  // Financial Calculations with salary inclusion logic - Memoizadas para performance
  const calcularTotalCustosFixos = useMemo(() => {
    return dados.custosFixos.reduce((total, custo) => {
      if (
        !dados.incluirSalarios &&
        ehSalario(custo.descricao)
      ) {
        return total
      }
      return total + (custo.valor || 0)
    }, 0)
  }, [dados.custosFixos, dados.incluirSalarios])

  const calcularTotalCustosVariaveis = useMemo(() => {
    return dados.custosVariaveis.reduce((total, custo) => total + ((custo.valor || 0)*(custo.quantidade || 0)), 0)
  }, [dados.custosVariaveis])

  const calcularCustoHora = useMemo(() => {
    if (totalHoursMonth > 0) {
      const valorhora = Number((calcularTotalCustosFixos / totalHoursMonth).toFixed(2));
      return valorhora ;
    }
    return 0;
  }, [calcularTotalCustosFixos, totalHoursMonth]);

  const calcularCustoOperacional = useMemo(() => {
    const custoHora = calcularCustoHora * duracaoProjeto
    const custoVariaveis = calcularTotalCustosVariaveis
    const custoMaoDeObra = maoDeObraHora * duracaoProjeto

    return custoVariaveis + custoHora + custoMaoDeObra
  }, [calcularCustoHora, duracaoProjeto, calcularTotalCustosVariaveis, maoDeObraHora])

  const calcularSubtotalItens = useMemo(() => {
    return dados.itens.reduce((total, item) => total + (item.totalItem || 0), 0)
  }, [dados.itens])

  const calcularSubtotalGeral = useMemo(() => {
    return calcularCustoOperacional + calcularSubtotalItens
  }, [calcularCustoOperacional, calcularSubtotalItens])

  const preco = useMemo(() => calcularPreco({
    custo: calcularSubtotalGeral,
    margem: dados.margemLucro,
    impostoPct,
    taxasPct: dados.taxasPct,
    desconto: dados.desconto,
    acrescimos: dados.acrescimos,
  }), [calcularSubtotalGeral, dados.margemLucro, impostoPct, dados.taxasPct, dados.desconto, dados.acrescimos])

  // calcularLucro = preço de venda sem impostos (custo + lucro); lucroReal = só o lucro.
  const calcularLucro = preco.precoSemImposto
  const lucroReal = preco.lucro
  const calcularImpostos = preco.impostos
  const calcularTotalFinal = preco.total

  // Função de formatação memoizada
  const formatarMoeda = useCallback((valor: number) => {
    if (!valor || isNaN(valor) || !isFinite(valor)) return "R$ 0,00"

    try {
      return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 2,
      })
    } catch (error) {
      return `R$ ${valor.toFixed(2).replace(".", ",")}`
    }
  }, [])

  // Direto na string: new Date('AAAA-MM-DD') é meia-noite UTC e no Brasil mostrava o dia anterior.
  const formatarData = useCallback((data: string) => (data ? data.slice(0, 10).split("-").reverse().join("/") : ""), [])

  const gerarPDF = useCallback(async () => {
    try {
      // Carrega o gerador só no clique: o jsPDF não pesa na abertura da calculadora.
      const { gerarOrcamentoPdf } = await import("@/utils/orcamento-pdf")
      gerarOrcamentoPdf(dados, calcularTotalFinal).save(`orcamento-${dados.numeroOrdem || 'sem-numero'}.pdf`)
    } catch (e) {
      console.error('Erro ao gerar PDF:', e)
      toast.error('Não foi possível gerar o PDF.')
    }
  }, [dados, calcularTotalFinal]);

  useEffect(() => {
    setDados((prev) => (prev.numeroOrdem ? prev : { ...prev, numeroOrdem: novoNumeroOrdem() }));
  }, []);

  const handleSaveOrcamento = async () => {
    if (!dados.empresa.id_company || !dados.cliente.id_client) {
      setError("Por favor, selecione uma empresa e um cliente antes de salvar.");
      toast.error("Selecione uma empresa e um cliente antes de salvar.");
      return;
    }
    if (calcularTotalFinal <= 0) {
      toast.error("O total está R$ 0,00: adicione itens na aba Serviço antes de salvar.");
      return;
    }
    if (preco.prejuizo && !confirm(`Este orçamento dá prejuízo (abaixo de ${formatarMoeda(preco.precoMinimo)}). Salvar mesmo assim?`)) {
      return;
    }
    if (isSaving) return; // evita salvar duas vezes com cliques seguidos

    setIsSaving(true);
    setError(null);

    try {
      const payload = {
        ...dados,
        totalFinal: calcularTotalFinal,
        // Resumo do cálculo: alimenta ponto de equilíbrio e alertas na Home.
        resumo: {
          custoFixo: calcularCustoHora * duracaoProjeto,
          custoVariavel: calcularTotalCustosVariaveis + calcularSubtotalItens,
          // Mão de obra é salário mensal: a Home soma maoDeObraHora × horasMes aos custos fixos do ponto de equilíbrio.
          custoMaoDeObra: maoDeObraHora * duracaoProjeto,
          maoDeObraHora,
          horasMes: totalHoursMonth,
          impostos: preco.impostos,
          taxas: preco.taxas,
          lucro: preco.lucro,
          precoMinimo: preco.precoMinimo,
          horas: duracaoProjeto,
        },
      };

      const response = await apiFetch('/api/dashboard/orcamentos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Falha ao salvar o orçamento.');
      }

      toast.success(`Orçamento ${dados.numeroOrdem} salvo! Veja em Projetos.`);
      // Próximo orçamento já ganha outro número, para não repetir o que acabou de ser salvo.
      setDados((prev) => ({ ...prev, numeroOrdem: novoNumeroOrdem(), data: new Date().toLocaleDateString('sv-SE') }));

    } catch (err: any) {
      console.error('Erro ao salvar orçamento:', err);
      setError(err.message || 'Ocorreu um erro desconhecido.');
      toast.error(err.message || 'Ocorreu um erro desconhecido.');
    } finally {
      setIsSaving(false);
    }
  };



  // Passos feitos: marcados nas abas para a pessoa ver o que falta.
  const passoInformacoes = Boolean(dados.empresaSelecionada && dados.cliente?.id_client)
  const passoCustos = calcularTotalCustosFixos > 0 || maoDeObraHora > 0
  const passoServico = Boolean(dados.descricaoServico?.trim()) && duracaoProjeto > 0

  return (
    <div className="min-h-screen bg-background p-4">
      <div className=" mb-6 text-center">
        {/* titulo */}
        <h1 className="text-4xl font-bold text-foreground flex items-center justify-center gap-3">
              <Calculator className="h-10 w-10 text-primary" />
              Gerador Profissional de Orçamentos
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
              Crie orçamentos precisos com cálculo inteligente de custos e exportação profissional em PDF
        </p>
        

        {/* bory */}
        <div className="grid grid-cols-1 gap-6 mt-6">
            
            {/* tudo */}
            <Tabs defaultValue="setup" className="space-y-6">
                <div className="overflow-x-auto">
                  <TabsList className="min-w-max">
                    <TabsTrigger value="setup">🏢 Informações{passoInformacoes && " ✓"}</TabsTrigger>
                    <TabsTrigger value="costs">💰 Custos{passoCustos && " ✓"}</TabsTrigger>
                    <TabsTrigger value="service">🔧 Serviço{passoServico && " ✓"}</TabsTrigger>
                    {/*<TabsTrigger value="taxes">📊 Impostos</TabsTrigger>*/}
                    {/*<TabsTrigger value="analytics">📈 Análises</TabsTrigger>*/}
                    {/*<TabsTrigger value="boletos">💳 Boletos</TabsTrigger>*/}
                    <TabsTrigger value="quote">📋 Orçamento</TabsTrigger>
                  </TabsList>
                </div>

                {/* Preço ao vivo: muda enquanto a pessoa mexe em qualquer aba */}
                <div className="z-10 rounded-xl border bg-background/90 p-4 shadow-sm backdrop-blur sm:sticky sm:top-0" aria-live="polite">
                  <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end sm:gap-x-8">
                    <div>
                      <p className="text-xs text-muted-foreground">Preço final</p>
                      <p className="text-2xl font-semibold tabular-nums">{formatarMoeda(calcularTotalFinal)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Mínimo (sem prejuízo)</p>
                      <p className="font-medium tabular-nums">{formatarMoeda(preco.precoMinimo)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Lucro</p>
                      <p className={`font-medium tabular-nums ${lucroReal < 0 ? "text-red-500" : "text-green-600"}`}>{formatarMoeda(lucroReal)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Horas</p>
                      <p className="font-medium tabular-nums">
                        {duracaoProjeto}h{duracaoProjeto > 0 && ` · ${formatarMoeda(calcularTotalFinal / duracaoProjeto)}/h`}
                      </p>
                    </div>
                    <div className="col-span-2 min-w-[160px] flex-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Margem real</span>
                        <span className="tabular-nums">{preco.margemReal.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${preco.margemReal < 0 ? "bg-red-500" : preco.margemReal < 10 ? "bg-amber-500" : "bg-green-500"}`}
                          style={{ width: `${Math.min(Math.max(preco.margemReal, 0), 50) * 2}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  {preco.prejuizo && (
                    <p className="mt-2 text-sm text-red-500">Este preço dá prejuízo: não cobre menos que {formatarMoeda(preco.precoMinimo)}.</p>
                  )}
                  {!preco.prejuizo && maoDeObraHora === 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">Sem mão de obra escolhida (aba Custos): o preço não inclui o salário de quem faz o serviço.</p>
                  )}
                </div>

                  <TabsContent value="setup" className="space-y-6">
                    {/* Company Selection */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Building className="h-5 w-5" />
                            Informações da Empresa
                          </div>
                          <Dialog open={showNewCompanyDialog} onOpenChange={setShowNewCompanyDialog}>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Plus className="h-4 w-4 mr-2" />
                                Nova Empresa
                              </Button>
                            </DialogTrigger>
                            {/* cadastro do empresa */}
                            <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                              <DialogHeader>
                                <DialogTitle>Adicionar Nova Empresa</DialogTitle>
                              </DialogHeader>
                              <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-name" className="text-right">
                                    Nome da Empresa <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="col-span-3">
                                    <Input
                                      id="company-name"
                                      value={formDataEmpresas.name}
                                      onChange={handleChange}
                                      className={formErrorsEmpresas.name ? "border-red-500" : ""}
                                    />
                                    {formErrorsEmpresas.name && <p className="text-red-500 text-xs mt-1">{formErrorsEmpresas.name}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-cnpj" className="text-right">
                                    CNPJ <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="col-span-3">
                                  <Input
                                    id="company-cnpj"
                                    value={formDataEmpresas.cnpj}
                                    onChange={(e) => {
                                      let value = e.target.value.replace(/\D/g, ''); // Remove não dígitos
                                      if (value.length > 14) value = value.slice(0, 14); // Limita a 14 dígitos
                                      // Aplica máscara apenas para exibição
                                      let formattedValue = value;
                                      if (value.length > 2) formattedValue = value.replace(/^(\d{2})(\d)/, '$1.$2');
                                      if (value.length > 5) formattedValue = formattedValue.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
                                      if (value.length > 8) formattedValue = formattedValue.replace(/\.(\d{3})(\d)/, '.$1/$2');
                                      if (value.length > 12) formattedValue = formattedValue.replace(/(\d{4})(\d)/, '$1-$2');
                                      setFormDataEmpresas(prev => ({ ...prev, cnpj: formattedValue }));
                                    }}
                                    className={formErrorsEmpresas.cnpj ? "border-red-500" : ""}
                                  />
                                    {formErrorsEmpresas.cnpj && <p className="text-red-500 text-xs mt-1">{formErrorsEmpresas.cnpj}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-email" className="text-right">Email <span className="text-red-500">*</span></Label>
                                  <div className="col-span-3">
                                  <Input
                                    id="company-email"
                                    type="email"
                                    value={formDataEmpresas.email}
                                    onChange={handleChange}
                                    className={formErrorsEmpresas.email ? "border-red-500" : ""}
                                  />
                                  {formErrorsEmpresas.email && <p className="text-red-500 text-xs mt-1">{formErrorsEmpresas.email}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-phone" className="text-right">
                                    Telefone <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="col-span-3">
                                  <Input
                                    id="company-phone"
                                    type="tel"
                                    value={formDataEmpresas.phone}
                                    onChange={(e) => {
                                      handleChange(e);
                                      
                                      // Remove todos os caracteres não numéricos e sinais negativos
                                      let value = e.target.value.replace(/\D/g, '').replace(/^-/, '');

                                      // Limita a 11 dígitos
                                      if (value.length > 11) {
                                        value = value.substring(0, 11);
                                      }

                                      // Aplica a máscara de telefone
                                      if (value.length <= 10) {
                                        // Formato para telefone fixo: (XX) XXXX-XXXX
                                        value = value.replace(/^(\d{2})(\d)/, '($1) $2');
                                        value = value.replace(/(\d{4})(\d)/, '$1-$2');
                                      } else if (value.length === 11) {
                                        // Formato para celular: (XX) 9XXXX-XXXX
                                        value = value.replace(/^(\d{2})(\d)/, '($1) $2');
                                        value = value.replace(/(\d{5})(\d)/, '$1-$2');
                                      }

                                      setFormDataEmpresas(prev => ({ ...prev, phone: value }));
                                    }}
                                    className={formErrorsEmpresas.phone ? "border-red-500" : ""}
                                  />
                                  {formErrorsEmpresas.phone && <p className="text-red-500 text-xs mt-1">{formErrorsEmpresas.phone}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-street" className="text-right">
                                    Rua
                                  </Label>
                                  <Input
                                    id="company-street"
                                    value={formDataEmpresas.street}
                                    onChange={handleChange}
                                    className="col-span-3"
                                  />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-number" className="text-right">
                                    Número
                                  </Label>
                                  <Input
                                    id="company-number"
                                    value={formDataEmpresas.number}
                                    onChange={handleChange}
                                    className="col-span-3"
                                  />
                                </div>
                                {/*Bairro */}
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-neighborhood" className="text-right">
                                    Bairro
                                  </Label>
                                  <Input
                                    id="company-neighborhood"
                                    value={formDataEmpresas.neighborhood}
                                    onChange={handleChange}
                                    className="col-span-3"
                                  />
                                </div>
                                {/*cep */}
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-cep" className="text-right">CEP</Label>
                                <Input
                                  id="company-cep"
                                  value={formDataEmpresas.cep}
                                  onBlur={(e) => handleCepBlur(e.target.value, 'company')}
                                  onChange={(e) => {
                                    handleChange(e);
                                    let value = e.target.value.replace(/\D/g, '').slice(0, 8);
                                    value = value.replace(/^(\d{5})(\d)/, '$1-$2');
                                    setFormDataEmpresas(prev => ({ ...prev, cep: value }));
                                  }}
                                  className="col-span-3"
                                />
                                </div>
                                {/*Estado */}
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-state" className="text-right">
                                    Estado
                                  </Label>
                                  <Select
                                    value={formDataEmpresas.state}
                                    onValueChange={(value) => {
                                      handleChange({
                                        target: {
                                          id: 'company-state',
                                          value: value
                                        }
                                      } as React.ChangeEvent<HTMLInputElement>);
                                    }}
                                  >
                                    <SelectTrigger className="col-span-3">
                                      <SelectValue placeholder="Selecione um estado" />
                                    </SelectTrigger>
                                    <SelectContent className="flex bg-background ">
                                      <SelectGroup>
                                        {['AC','AL','AP','AM','BA','CE','DF','ES','GO',
                                          'MA','MT','MS','MG','PA','PB','PR','PE','PI',
                                          'RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map((sigla) => (
                                          <SelectItem key={sigla} value={sigla}>
                                            {sigla}
                                          </SelectItem>
                                        ))}
                                      </SelectGroup>
                                    </SelectContent>
                                  </Select>
                                </div>
                                {/*Cidade */}
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="company-city" className="text-right">
                                    Cidade
                                  </Label>
                                  <Select
                                    value={formDataEmpresas.city}
                                    onValueChange={(value) => {
                                      handleChange({
                                        target: {
                                          id: 'company-city',
                                          value: value
                                        }
                                      } as React.ChangeEvent<HTMLInputElement>);
                                    }}
                                    disabled={!formDataEmpresas.state || isCompanyCitiesLoading}
                                  >
                                    <SelectTrigger className="col-span-3">
                                      <SelectValue placeholder={isCompanyCitiesLoading ? "Carregando..." : "Selecione uma cidade"} />
                                    </SelectTrigger>
                                    <SelectContent className="flex bg-background ">
                                      <SelectGroup>
                                        {companyCities.map((city) => (
                                          <SelectItem key={city.id} value={city.nome}>
                                            {city.nome}
                                          </SelectItem>
                                        ))}
                                      </SelectGroup>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <div className="flex justify-end gap-4">
                                <Button variant="outline" onClick={handleCancelEmpresas}>
                                  Cancelar
                                </Button>
                                <Button onClick={handleSaveEmpresas} disabled={isLoading}>
                                  {isLoading ? 'Salvando...' : 'Salvar Empresa'}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div>
                          <TooltipHelper content="Selecione uma empresa cadastrada ou adicione uma nova">
                            <Label>Selecionar Empresa</Label>
                          </TooltipHelper>
                          <Select value={dados.empresaSelecionada} onValueChange={selecionarEmpresa}>
                            <SelectTrigger>
                              <SelectValue placeholder="Escolha uma empresa cadastrada..." />
                            </SelectTrigger>
                            <SelectContent className="flex bg-muted " >
                              {empresasCadastradas.map((empresa) => (
                                <SelectItem className="flex bg-background m-1 rounded-lg" key={empresa.id_company} value={empresa.id_company}>
                                  <div className="flex items-center gap-2">
                                    <div className="bg-primary text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded">
                                      {empresa.logoChar}
                                    </div>
                                    <div>
                                      <div className="font-medium">{empresa.nome}</div>
                                      <div className="text-xs text-gray-500">{empresa.cnpj}</div>
                                    </div>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {dados.empresaSelecionada && (
                          <div className="bg-muted p-4 rounded-lg">
                            <h4 className="font-semibold text-center mb-2">Detalhes da Empresa Selecionada:</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div className="text-left">
                                <p>
                                  <strong>Nome:</strong> {dados.empresa.nome}
                                </p>
                                <p>
                                  <strong>CNPJ:</strong> {dados.empresa.cnpj}
                                </p>
                                <p>
                                  <strong>Telefone:</strong> {dados.empresa.telefone}
                                </p>
                                <p>
                                  <strong>Email:</strong> {dados.empresa.email}
                                </p>
                              </div>
                              <div className="text-left" >
                                <p>
                                  <strong>Endereço:</strong> {dados.empresa.endereco_rua}, {dados.empresa.endereco_numero}
                                </p>
                                <p>
                                  <strong>Cidade:</strong> {dados.empresa.endereco_cidade}, {dados.empresa.endereco_estado}
                                </p>
                                <p>CEP: {dados.empresa.endereco_cep}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>



                    {/* Client Selection */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Informações do Cliente
                          </div>
                          <Dialog open={showNewClientDialog} onOpenChange={setShowNewClientDialog}>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                <Plus className="h-4 w-4 mr-2" />
                                Novo Cliente
                              </Button>
                            </DialogTrigger>
                            {/* cadastro do cliente */}
                            <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                              <DialogHeader>
                                <DialogTitle>Adicionar Novo Cliente</DialogTitle>
                              </DialogHeader>
                              <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-name" className="text-right">
                                    Nome Completo <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="col-span-3">
                                  <Input
                                    id="client-name"
                                    type="text"
                                    value={formDataClient.nome}
                                    onChange={handleChangeClient}
                                    className={formErrorsClient.nome ? "border-red-500" : ""}
                                  />
                                  {formErrorsClient.nome && <p className="text-red-500 text-xs mt-1">{formErrorsClient.nome}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label className="text-right">Tipo de Pessoa</Label>
                                  <RadioGroup
                                    value={personType}
                                    onValueChange={(value: 'fisica' | 'juridica') => {
                                      setPersonType(value);
                                      setFormDataClient(prev => ({ ...prev, personType: value }));
                                    }}
                                    className="col-span-3 flex space-x-4"
                                  >
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="fisica" id="fisica" />
                                      <Label htmlFor="fisica">Pessoa Física</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="juridica" id="juridica" />
                                      <Label htmlFor="juridica">Pessoa Jurídica</Label>
                                    </div>
                                  </RadioGroup>
                                </div>

                                {personType === 'fisica' ? (
                                  <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="client-cpf" className="text-right">
                                      CPF <span className="text-red-500">*</span>
                                    </Label>
                                    <div className="col-span-3">
                                    <Input
                                      id="client-cpf"
                                      value={formDataClient.cpf}
                                      onChange={(e) => {
                                        let value = e.target.value.replace(/\D/g, '');
                                        if (value.length > 11) value = value.slice(0, 11);
                                        let formattedValue = value;
                                        if (value.length > 3) formattedValue = value.replace(/^(\d{3})(\d)/, '$1.$2');
                                        if (value.length > 6) formattedValue = formattedValue.replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3');
                                        if (value.length > 9) formattedValue = formattedValue.replace(/\.(\d{3})(\d)/, '.$1-$2');
                                        handleChangeClient({
                                          target: {
                                            id: 'client-cpf',
                                            value: formattedValue
                                          }
                                        } as React.ChangeEvent<HTMLInputElement>);
                                      }}
                                      className={formErrorsClient.cpf ? "border-red-500" : ""}
                                      placeholder="000.000.000-00"
                                      required
                                    />
                                    {formErrorsClient.cpf && <p className="text-red-500 text-xs mt-1">{formErrorsClient.cpf}</p>}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="client-cnpj" className="text-right">
                                      CNPJ <span className="text-red-500">*</span>
                                    </Label>
                                    <div className="col-span-3">
                                    <Input
                                      id="client-cnpj"
                                      value={formDataClient.cnpj}
                                      onChange={(e) => {
                                        let value = e.target.value.replace(/\D/g, '');
                                        if (value.length > 14) value = value.slice(0, 14);
                                        let formattedValue = value;
                                        if (value.length > 2) formattedValue = value.replace(/^(\d{2})(\d)/, '$1.$2');
                                        if (value.length > 5) formattedValue = formattedValue.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
                                        if (value.length > 8) formattedValue = formattedValue.replace(/\.(\d{3})(\d)/, '.$1/$2');
                                        if (value.length > 12) formattedValue = formattedValue.replace(/(\d{4})(\d)/, '$1-$2');
                                        handleChangeClient({
                                          target: {
                                            id: 'client-cnpj',
                                            value: formattedValue
                                          }
                                        } as React.ChangeEvent<HTMLInputElement>);
                                      }}
                                      className={formErrorsClient.cnpj ? "border-red-500" : ""}
                                      placeholder="00.000.000/0000-00"
                                      required
                                    />
                                    {formErrorsClient.cnpj && <p className="text-red-500 text-xs mt-1">{formErrorsClient.cnpj}</p>}
                                    </div>
                                  </div>
                                )}
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-email" className="text-right">Email <span className="text-red-500">*</span></Label>
                                  <div className="col-span-3">
                                  <Input
                                    id="client-email"
                                    type="email"
                                    value={formDataClient.email}
                                    onChange={handleChangeClient}
                                    className={formErrorsClient.email ? "border-red-500" : ""}
                                  />
                                  {formErrorsClient.email && <p className="text-red-500 text-xs mt-1">{formErrorsClient.email}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-phone" className="text-right">
                                    Telefone <span className="text-red-500">*</span>
                                  </Label>
                                  <div className="col-span-3">
                                  <Input
                                    id="client-phone"
                                    type="tel"
                                    value={formDataClient.telefone}
                                    onChange={(e) => {
                                      // Remove tudo que não for dígito e evita números negativos
                                      let value = e.target.value.replace(/\D/g, '').replace(/^-/, '');

                                      // Limita a 11 dígitos
                                      if (value.length > 11) {
                                        value = value.substring(0, 11);
                                      }

                                      // Aplica a máscara de telefone (XX) XXXXX-XXXX
                                      let formattedValue = value;
                                      if (value.length > 0) {
                                        formattedValue = `(${value.substring(0, 2)}`;
                                      }
                                      if (value.length > 2) {
                                        formattedValue = `(${value.substring(0, 2)}) ${value.substring(2, 7)}`;
                                      }
                                      if (value.length > 7) {
                                        formattedValue = `(${value.substring(0, 2)}) ${value.substring(2, 7)}-${value.substring(7)}`;
                                      }

                                      setFormDataClient(prev => ({ ...prev, telefone: formattedValue }));
                                    }}
                                    className={formErrorsClient.telefone ? "border-red-500" : ""}
                                    placeholder="(00) 00000-0000"
                                  />
                                  {formErrorsClient.telefone && <p className="text-red-500 text-xs mt-1">{formErrorsClient.telefone}</p>}
                                  </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-street" className="text-right">
                                    Rua
                                  </Label>
                                  <Input
                                    id="client-street"
                                    value={formDataClient.endereco_rua}
                                    onChange={handleChangeClient}
                                    className="col-span-3"
                                  />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-number" className="text-right">
                                    Número
                                  </Label>
                                  <Input
                                    id="client-number"
                                    value={formDataClient.endereco_numero}
                                    onChange={handleChangeClient}
                                    className="col-span-3"
                                  />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-cep" className="text-right">CEP</Label>
                                  <Input
                                    id="client-cep"
                                    value={formDataClient.endereco_cep}
                                    onBlur={(e) => handleCepBlur(e.target.value, 'client')}
                                    onChange={(e) => {
                                      let value = e.target.value.replace(/\D/g, '').slice(0, 8);
                                      value = value.replace(/^(\d{5})(\d)/, '$1-$2');
                                      setFormDataClient(prev => ({ ...prev, endereco_cep: value }));
                                    }}
                                    className="col-span-3"
                                    placeholder="00000-000"
                                  />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-state" className="text-right">
                                    Estado
                                  </Label>
                                  <Select
                                    value={formDataClient.endereco_estado}
                                    onValueChange={(value) => {
                                      handleChangeClient({
                                        target: {
                                          id: 'client-state',
                                          value: value
                                        }
                                      } as React.ChangeEvent<HTMLInputElement>);
                                    }}
                                  >
                                    <SelectTrigger className="col-span-3">
                                      <SelectValue placeholder="Selecione um estado" />
                                    </SelectTrigger>
                                    <SelectContent className="flex bg-background ">
                                      <SelectGroup>
                                        {['AC','AL','AP','AM','BA','CE','DF','ES','GO',
                                          'MA','MT','MS','MG','PA','PB','PR','PE','PI',
                                          'RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map((sigla) => (
                                          <SelectItem key={sigla} value={sigla}>
                                            {sigla}
                                          </SelectItem>
                                        ))}
                                      </SelectGroup>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-city" className="text-right">
                                    Cidade
                                  </Label>
                                  <Select
                                    value={formDataClient.endereco_cidade}
                                    onValueChange={(value) => {
                                      handleChangeClient({
                                        target: {
                                          id: 'client-city',
                                          value: value
                                        }
                                      } as React.ChangeEvent<HTMLInputElement>);
                                    }}
                                    disabled={!formDataClient.endereco_estado || isClientCitiesLoading}
                                  >
                                    <SelectTrigger className="col-span-3">
                                      <SelectValue placeholder={isClientCitiesLoading ? "Carregando..." : "Selecione uma cidade"} />
                                    </SelectTrigger>
                                    <SelectContent className="flex bg-background ">
                                      <SelectGroup>
                                        {clientCities.map((city) => (
                                          <SelectItem key={city.id} value={city.nome}>
                                            {city.nome}
                                          </SelectItem>
                                        ))}
                                      </SelectGroup>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                  <Label htmlFor="client-notes" className="text-right">
                                    Observações
                                  </Label>
                                  <Input
                                    id="client-notes"
                                    value={formDataClient.observacoes}
                                    onChange={handleChangeClient}
                                    className="col-span-3"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-4">
                                <Button variant="outline" onClick={handleCancelCliente}>
                                  Cancelar
                                </Button>
                                <Button onClick={handleSaveClient} disabled={isLoading}>
                                  {isLoading ? 'Salvando...' : 'Salvar Cliente'}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <TooltipHelper content="Selecione um cliente cadastrado ou adicione um novo">
                            <Label>Selecionar Cliente</Label>
                          </TooltipHelper>
                          <Select value={dados.clienteSelecionado} onValueChange={selecionarCliente}>
                            <SelectTrigger>
                              <SelectValue placeholder="Escolha um cliente cadastrado..." />
                            </SelectTrigger>
                            <SelectContent className="flex bg-muted">
                              {clientesCadastrados.map((cliente) => (
                                <SelectItem className="flex bg-background m-1 rounded-lg" key={cliente.id_client} value={cliente.id_client}>
                                  <div className="flex  items-center gap-2">
                                    <div className="font-medium">{cliente.nome}</div>
                                    <div className="text-xs text-gray-500">
                                      <strong>{cliente.cpf ? "CPF" : "CNPJ"}:</strong> {cliente.cpf || cliente.cnpj || (cliente.cpf ? "100.000.000-01" : "10.000.000/0000-01")} • <strong>Telefone:</strong> {cliente.telefone}
                                    </div>
                                    {cliente.observacoes && <div className="text-xs text-blue-600">{cliente.observacoes}</div>}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {dados.clienteSelecionado && (
                          <div className="bg-muted p-4 rounded-lg">
                            <h4 className="font-semibold mb-2">Detalhes do Cliente Selecionado:</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div className="text-left">
                                <p>
                                  <strong>Nome:</strong> {dados.cliente.nome}
                                </p>
                                <p>
                                  <strong>{dados.cliente.cpf ? "CPF" : "CNPJ"}:</strong> {dados.cliente.cpf || dados.cliente.cnpj || (dados.cliente.cpf ? "000.000.000-00" : "00.000.000/0000-00")}
                                </p>
                                <p>
                                  <strong>Telefone:</strong> {dados.cliente.telefone}
                                </p>
                                <p>
                                  <strong>Email:</strong> {dados.cliente.email}
                                </p>
                              </div>
                              <div className="text-left">
                                <p>
                                  <strong>Endereço:</strong> {dados.cliente.endereco_rua}, {dados.cliente.endereco_numero}                            
                                </p>
                                <p>
                                  <strong>Cidade:</strong> {dados.cliente.endereco_cidade}, {dados.cliente.endereco_estado}
                                </p>
                                <p>CEP: {dados.cliente.endereco_cep}</p>
                                {dados.cliente.observacoes && (
                                  <div className="mt-2 p-2 bg-blue-50 rounded text-blue-700">
                                    <strong>Observações:</strong> {dados.cliente.observacoes}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Business Configuration */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Configuração do Negócio</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                          <div>
                            <TooltipHelper content="Percentual do preço de venda (sem impostos) que fica como lucro. Ex.: 30% sobre um custo de R$ 1.000 dá preço de R$ 1.428,57. Recomendado: 25% ou mais">
                              <Label htmlFor="margem-lucro">Margem de Lucro (%)</Label>
                            </TooltipHelper>
                            <NumberInput
                              min={0}
                              max={MARGEM_MAXIMA}
                              value={dados.margemLucro}
                              onChange={(newValue) => setDados((prev) => ({ ...prev, margemLucro: newValue }))}
                            />
                          </div>
                          <div>
                            <TooltipHelper content="Selecione o regime tributário da sua empresa. Isso ajustará a alíquota de imposto automaticamente.">
                              <Label htmlFor="regime-tributario">Regime Tributário</Label>
                            </TooltipHelper>
                            <Select value={regimeTributario} onValueChange={handleRegimeTributarioChange}>
                              <SelectTrigger id="regime-tributario">
                                <SelectValue placeholder="Selecione o regime" />
                              </SelectTrigger>
                              <SelectContent className="flex bg-background ">
                                <SelectItem value="MEI">MEI (Taxa Fixa)</SelectItem>
                                <SelectItem value="ME">ME (Simples Nacional)</SelectItem>
                              </SelectContent>
                            </Select>

                            <div className="mt-2 space-y-2">
                              <TooltipHelper content="Quanto a empresa faturou nos últimos 12 meses (RBT12). Define a faixa do Simples e o limite do MEI.">
                                <Label htmlFor="rbt12">Faturamento dos últimos 12 meses</Label>
                              </TooltipHelper>
                              <CurrencyInput
                                id="rbt12"
                                value={dados.rbt12 ?? 0}
                                onChange={(v) => setDados((prev) => ({ ...prev, rbt12: v }))}
                                placeholder="R$ 0,00"
                              />
                            </div>

                            {regimeTributario === 'ME' && (
                              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <TooltipHelper content="Pergunte ao contador. Comércio: I. Indústria: II. Muitos serviços (consultoria, TI, engenharia, design...) dependem do Fator R: escolha 'Serviço com Fator R' e o app decide entre III e V pela folha.">
                                    <Label htmlFor="anexo">Anexo do Simples</Label>
                                  </TooltipHelper>
                                  <Select value={dados.anexo ?? 'III'} onValueChange={(v) => setDados((prev) => ({ ...prev, anexo: v }))}>
                                    <SelectTrigger id="anexo"><SelectValue /></SelectTrigger>
                                    <SelectContent className="bg-background">
                                      <SelectItem value="I">Anexo I (comércio)</SelectItem>
                                      <SelectItem value="II">Anexo II (indústria)</SelectItem>
                                      <SelectItem value="R">Serviço com Fator R (III ou V)</SelectItem>
                                      <SelectItem value="III">Anexo III (serviços)</SelectItem>
                                      <SelectItem value="IV">Anexo IV (serviços)</SelectItem>
                                      <SelectItem value="V">Anexo V (serviços)</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <TooltipHelper content="Salários + pró-labore + encargos pagos nos últimos 12 meses. Se for 28% ou mais do faturamento (Fator R), o Anexo V paga como Anexo III.">
                                    <Label htmlFor="folha12">Folha dos últimos 12 meses</Label>
                                  </TooltipHelper>
                                  <CurrencyInput
                                    id="folha12"
                                    value={dados.folha12 ?? 0}
                                    onChange={(v) => setDados((prev) => ({ ...prev, folha12: v }))}
                                    placeholder="R$ 0,00"
                                  />
                                </div>
                              </div>
                            )}

                            <div className="mt-2">
                              <TooltipHelper content="Taxa da maquininha/parcelamento, comissão, calote e reserva: tudo que sai do valor recebido. Vem preenchido do Perfil Financeiro.">
                                <Label htmlFor="taxas">Taxas sobre a venda (%)</Label>
                              </TooltipHelper>
                              <Input
                                id="taxas"
                                type="number"
                                min={0}
                                max={50}
                                step={0.01}
                                value={dados.taxasPct ?? 0}
                                onChange={(e) => setDados((prev) => ({ ...prev, taxasPct: Math.min(Math.max(Number(e.target.value) || 0, 0), 50) }))}
                              />
                            </div>

                            <p className="text-xs text-gray-500 mt-2">
                              {regimeTributario === 'MEI' ? (
                                <>Imposto por venda: <strong>nenhum</strong>. Lance o boleto mensal do DAS nos <strong>Custos Fixos</strong>.</>
                              ) : (
                                <>
                                  Alíquota efetiva: <strong>{simples.aliquota.toLocaleString('pt-BR')}%</strong> sobre o valor cobrado
                                  {' '}(Anexo {simples.anexoAplicado}, faixa {simples.faixa}
                                  {simples.fatorR !== null && <>, Fator R {(simples.fatorR * 100).toFixed(1)}%</>})
                                </>
                              )}
                            </p>
                            {regimeTributario === 'ME' && dados.anexo === 'R' && simples.anexoAplicado === 'V' && (dados.rbt12 ?? 0) > 0 && (
                              <p className="text-xs text-amber-500 mt-1">
                                Com a folha em {(FATOR_R_MINIMO * 100).toFixed(0)}% do faturamento você pagaria pelo Anexo III, que é mais barato. Vale conversar com o contador.
                              </p>
                            )}
                            {regimeTributario === 'ME' && (dados.rbt12 ?? 0) > LIMITE_SIMPLES && (
                              <p className="text-xs text-red-500 mt-1">
                                Faturamento acima de {formatarMoeda(LIMITE_SIMPLES)} por ano: a empresa sai do Simples Nacional. O cálculo de imposto aqui deixa de valer; procure o contador.
                              </p>
                            )}
                            {regimeTributario === 'MEI' && (dados.rbt12 ?? 0) > LIMITE_MEI && (
                              <p className="text-xs text-red-500 mt-1">
                                Faturamento acima do limite do MEI ({formatarMoeda(LIMITE_MEI)} por ano): risco de desenquadramento. Procure o contador.
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* custo */}  
                  <TabsContent value="costs" className="space-y-6">
                      
                      {/* Fixed Costs */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <TooltipHelper content="Gastos que você tem todo mês, independente de quantos serviços fizer (aluguel, energia, internet, etc.)">
                              <span>Custos Fixos Mensais</span>
                            </TooltipHelper>
                            <Button onClick={adicionarCustoFixo} size="sm">
                              <Plus className="h-4 w-4 mr-2" />
                              Adicionar Custo
                            </Button>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2 mt-4">
                            <Label>Dias da Semana Trabalhados</Label>
                            <div className="flex flex-wrap gap-4">
                              {Object.keys(workDays).map((day) => (
                                <div key={day} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`fixed-cost-${day}`}
                                    checked={workDays[day as keyof typeof workDays]}
                                    onCheckedChange={() =>
                                      handleWorkDayChange(day as keyof typeof workDays)
                                    }
                                  />
                                  <Label htmlFor={`fixed-cost-${day}`} className="capitalize">
                                    {day}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-2 mt-4">
                            <Label htmlFor="fixed-costs-hours-per-day">Horas Trabalhadas por Dia (somando a equipe)</Label>
                            <Input
                              id="fixed-costs-hours-per-day"
                              type="number"
                              value={fixedCostsHoursPerDay}
                              onChange={(e) => setFixedCostsHoursPerDay(Number(e.target.value))}
                            />
                          </div>
                          <div className="space-y-2 mt-4">
                            <TooltipHelper content="Das horas trabalhadas, quantas viram cobrança? Vendas, administração, retrabalho, férias e feriados não são pagos. O normal é de 60% a 70%.">
                              <Label htmlFor="pct-faturavel">Horas faturáveis (%)</Label>
                            </TooltipHelper>
                            <Input
                              id="pct-faturavel"
                              type="number"
                              min={10}
                              max={100}
                              value={pctFaturavel}
                              onChange={(e) => setPctFaturavel(Math.min(Math.max(Number(e.target.value) || 0, 10), 100))}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-3 mb-4">
                            <div className="text-center">
                              <p className="text-sm text-muted-foreground">Dias/mês (média do ano)</p>
                              <p className="text-xl font-bold">{daysPerMonth.toLocaleString('pt-BR')}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-sm text-muted-foreground">Horas faturáveis/mês</p>
                              <p className="text-xl font-bold">{totalHoursMonth.toLocaleString('pt-BR')}h</p>
                            </div>
                          </div>
                        <div className="space-y-3">
                          {dados.custosFixos.map((custo) => {
                            const isSalario = ehSalario(custo.descricao);
                            const isExcluded = !dados.incluirSalarios && isSalario;

                            return (
                              <div key={custo.id} className={`flex gap-3 items-center ${isExcluded ? "opacity-50" : ""}`}>
                                <div className="flex-1">
                                  <Input
                                    placeholder="Descrição do custo"
                                    value={custo.descricao}
                                    onChange={(e) => atualizarCustoFixo(custo.id, "descricao", e.target.value)}
                                    disabled={isExcluded}
                                  />
                                </div>
                                <div className="w-32">
                                  <CurrencyInput
                                    id={`custo-fixo-valor-${custo.id}`}
                                    value={custo.valor}
                                    onChange={(newValue) => atualizarCustoFixo(custo.id, "valor", newValue)}
                                    disabled={isExcluded}
                                    placeholder="R$ 0,00"
                                    className="w-32"
                                  />
                                </div>
                                <Button variant="destructive" size="sm" onClick={() => removerCustoFixo(custo.id)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                                {isExcluded && (
                                  <Badge variant="secondary" className="text-xs">
                                    Excluído
                                  </Badge>
                                )}
                              </div>
                            );
                          })}
                          <div className="flex justify-between items-center pt-3 border-t">
                            <span className="font-semibold">Total Custos Fixos:</span>
                            <span className="font-bold text-lg text-red-600">{formatarMoeda(calcularTotalCustosFixos)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">Custo por Hora:</span>
                            <span className="text-sm font-semibold text-blue-600">{formatarMoeda(calcularCustoHora)}</span>
                          </div>
                        </div>
                        </CardContent>
                      </Card>

                      {/* Enhanced Variable Costs */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <TooltipHelper content="Gastos que variam conforme cada serviço (materiais, combustível, peças, etc.)">
                              <div className="flex items-center gap-2">
                                <Package className="h-5 w-5" />
                                <span>Custos Variáveis por Serviço</span>
                              </div>
                            </TooltipHelper>
                            <Button onClick={adicionarCustoVariavel} size="sm">
                              <Plus className="h-4 w-4 mr-2" />
                              Adicionar Custo
                            </Button>
                          </CardTitle>
                        </CardHeader>

                        {/*Carda de custo */}
                        <CardContent>
                          <div className="space-y-4">
                            {dados.custosVariaveis.map((custo) => (
                              <div key={custo.id} className="p-4 border rounded-lg bg-muted">
                                <div className="grid grid-cols-1 md:grid-cols-4 md:grid-cols-[10%_45%_auto_auto_5%] gap-4">
                                  
                                  {/* lista de cadegoria */}
                                  <div>
                                    <TooltipHelper content="Tipo de custo variável">
                                      <Label className="text-xs">Categoria</Label>
                                    </TooltipHelper>
                                    <Select
                                      value={custo.categoria}
                                      onValueChange={(value) => atualizarCustoVariavel(custo.id, "categoria", value)}
                                    >
                                      <SelectTrigger className="h-8">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent className="flex bg-background " >
                                        <SelectItem value="Material">📦 Material</SelectItem>
                                        <SelectItem value="Transporte">🚗 Transporte</SelectItem>
                                        <SelectItem value="Ferramenta">🔧 Ferramentas</SelectItem>
                                        <SelectItem value="Equipe">👥 Equipe</SelectItem>
                                        <SelectItem value="Equipamento">⚙️ Equipamento</SelectItem>
                                        <SelectItem value="Outros">📋 Outros</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  {/* descriçao */}
                                  <div className="md:col-span-2">
                                    <TooltipHelper content="Descrição detalhada do custo">
                                      <Label className="text-xs">Descrição</Label>
                                    </TooltipHelper>
                                    <Input
                                      className="h-8"
                                      placeholder="ex: Parafusos M6, Gasolina, etc."
                                      value={custo.descricao}
                                      onChange={(e) => atualizarCustoVariavel(custo.id, "descricao", e.target.value)}
                                    />
                                  </div>
                                  
                                  {/* valores QT e unidade */}
                                  {custo.categoria === 'Equipe' ? (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                      <div>
                                        <TooltipHelper content="Número de pessoas na equipe">
                                          <Label className="text-xs">Nº Pessoas</Label>
                                        </TooltipHelper>
                                        <NumberInput
                                          className="h-8"
                                          min={1}
                                          placeholder="1"
                                          value={custo.pessoas || 0}
                                          onChange={(newValue) => {
                                            atualizarCustoVariavel(custo.id, "pessoas" as keyof VariableCost, newValue);
                                          }}
                                        />
                                      </div>
                                      <div>
                                      <TooltipHelper content="Total de horas trabalhadas pela equipe">
                                        <Label className="text-xs">Horas</Label>
                                      </TooltipHelper>
                                      <NumberInput
                                        className="h-8"
                                        min={0}
                                        max={24}
                                        placeholder="0"
                                        value={custo.horas || 0}
                                        onChange={(newValue) => {
                                          atualizarCustoVariavel(custo.id, "horas" as keyof VariableCost, newValue);
                                        }}
                                      />
                                      </div>
                                      <div>
                                        <TooltipHelper content="Valor por hora de cada membro da equipe">
                                          <Label className="text-xs">Valor/Hora (R$)</Label>
                                        </TooltipHelper>
                                        <CurrencyInput
                                          id={`custo-variavel-valor-hora-${custo.id}`}
                                          className="h-8"
                                          placeholder="0,00"
                                          value={custo.valorHora || 0}
                                          onChange={(newValue) => {
                                            atualizarCustoVariavel(custo.id, "valorHora" as keyof VariableCost, newValue);
                                          }}
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-[auto_auto_25%] gap-2">
                                      <div>
                                        <TooltipHelper content="Valor unitário ou total do custo">
                                          <Label className="text-xs">Valor (R$)</Label>
                                        </TooltipHelper>
                                        <CurrencyInput
                                          id={`custo-variavel-valor-${custo.id}`}
                                          className="h-8"
                                          placeholder="0,00"
                                          value={custo.valor}
                                          onChange={(newValue) => {
                                            atualizarCustoVariavel(custo.id, "valor", newValue);
                                          }}
                                        />
                                      </div>
                                      <div>
                                        <TooltipHelper content="Quantidade total">
                                          <Label className="text-xs">QT</Label>
                                        </TooltipHelper>
                                        <NumberInput
                                          className="h-8"
                                          min={0}
                                          placeholder="0,00"
                                          value={custo.quantidade}
                                          onChange={(newValue) => {
                                            atualizarCustoVariavel(custo.id, "quantidade", newValue);
                                          }}
                                        />
                                      </div>
                                      <div>
                                        <TooltipHelper content="Unidade de medida (kg, litros, unidades, etc.)">
                                          <Label className="text-xs">Unidade</Label>
                                        </TooltipHelper>
                                        <Select
                                          value={custo.unidade}
                                          onValueChange={(value) => atualizarCustoVariavel(custo.id, "unidade", value)}
                                        >
                                          <SelectTrigger className="h-8">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent className="flex bg-background ">
                                            <SelectItem value="unidade">un</SelectItem>
                                            <SelectItem value="kg">kg</SelectItem>
                                            <SelectItem value="litros">L</SelectItem>
                                            <SelectItem value="metros">m</SelectItem>
                                            <SelectItem value="horas">h</SelectItem>
                                            <SelectItem value="dias">dias</SelectItem>
                                            <SelectItem value="pacote">pacote</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </div>
                                  )}

                                  {/* botão de lixo */}
                                  <div className="flex items-end w-10">
                                    <Button variant="destructive" size="sm" onClick={() => removerCustoVariavel(custo.id)}>
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>

                                </div>

                                 {/* observaçâo */}
                                 <div className="grid grid-cols-1 md:grid-cols-[80%_auto] gap-2">
                                    <div className="mt-2">
                                  <TooltipHelper content="Observações adicionais sobre este custo">
                                    <Label className="text-xs">Observações</Label>
                                  </TooltipHelper>
                                  <Input
                                    className="h-8 text-xs"
                                    placeholder="Observações adicionais sobre este custo..."
                                    value={custo.observacoes}
                                    onChange={(e) => atualizarCustoVariavel(custo.id, "observacoes", e.target.value)}
                                  />
                                    </div>
                                    <div className="mt-2">
                                    <TooltipHelper content="Valor todal desse material">
                                      <Label className="text-xs">Valor do material</Label>
                                    </TooltipHelper>
                                    <p className="text-xl h-8 text-left font-bold text-blue-600">{formatarMoeda((custo.valor || 0)*(custo.quantidade || 0))}</p>
                                    </div>
                                 </div>
                                

                              </div>
                            ))}

                            {dados.custosVariaveis.length === 0 && (
                              <div className="text-center py-8 text-gray-500">
                                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p>Nenhum custo variável adicionado ainda</p>
                                <p className="text-sm">
                                  Clique em &ldquo;Adicionar Custo&rdquo; para incluir materiais, transporte, ferramentas, etc.
                                </p>
                              </div>
                            )}

                            <div className="flex justify-between items-center pt-3 border-t">
                              <span className="font-semibold">Total Custos Variáveis:</span>
                              <span className="font-bold text-lg text-orange-600">
                                {formatarMoeda(calcularTotalCustosVariaveis)}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <MaoDeObra onLaborSelect={(labor) => setDados((prev) => ({ ...prev, maoDeObraHora: labor.valor_hora, maoDeObraNome: labor.nome }))} />

                  </TabsContent>
                    
                  <TabsContent value="service" className="space-y-6">
                    {/* Service Configuration */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Configuração do Serviço</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* 
                          <div>
                            <TooltipHelper content="Número único para identificar este orçamento">
                              <Label htmlFor="numero-ordem">Número da Orçamento</Label>
                            </TooltipHelper>
                            <Input
                              id="numero-ordem"
                              value={dados.numeroOrdem}
                              onChange={(e) => setDados((prev) => ({ ...prev, numeroOrdem: e.target.value }))}
                            />
                          </div>
                            */}
                          <div>
                            <TooltipHelper content="Data de criação do orçamento">
                              <Label htmlFor="data">Data</Label>
                            </TooltipHelper>
                            <Input
                              id="data"
                              type="date"
                              value={dados.data}
                              onChange={(e) => setDados((prev) => ({ ...prev, data: e.target.value }))}
                            />
                          </div>
                           {/*Tempo de Execução */}
                           <div>
                              <TooltipHelper content="A duração do projeto é definida no seletor de período na seção 'Cálculo de Valor/Hora'">
                                <Label htmlFor="duracao-projeto">Período de Execução</Label>
                              </TooltipHelper>
                              <DateRangeSelector
                            onDateRangeChange={handleDateChange}
                            workDays={selectedDays}
                            hoursPerDay={hoursPerDay}
                          />
                            </div>
                          <div className="md:col-span-2 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <Label htmlFor="horas-projeto">Horas do projeto</Label>
                              <span className="text-xs text-muted-foreground">ou escolha o período no calendário</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <input
                                type="range"
                                aria-label="Horas do projeto"
                                min={1}
                                max={Math.max(400, duracaoProjeto)}
                                value={duracaoProjeto}
                                onChange={(e) => setDuracaoProjeto(Number(e.target.value))}
                                className="flex-1 accent-primary"
                              />
                              <Input
                                id="horas-projeto"
                                type="number"
                                min={1}
                                className="w-24"
                                value={duracaoProjeto}
                                onChange={(e) => setDuracaoProjeto(Math.max(Number(e.target.value) || 0, 0))}
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {[8, 20, 40, 80, 160, 320].map((h) => (
                                <Button key={h} type="button" size="sm" variant={duracaoProjeto === h ? "default" : "outline"} onClick={() => setDuracaoProjeto(h)}>
                                  {h}h
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div>
                          <TooltipHelper content="Descrição detalhada do que será feito no serviço">
                            <Label htmlFor="descricao-servico">Descrição do Serviço</Label>
                          </TooltipHelper>
                          <Textarea
                            id="descricao-servico"
                            value={dados.descricaoServico}
                            onChange={(e) => setDados((prev) => ({ ...prev, descricaoServico: e.target.value }))}
                            placeholder="Descrição detalhada do serviço a ser prestado..."
                            rows={4}
                          />
                        </div>
                      </CardContent>
                      
                    </Card>

                    {/* Cost Analysis */}
                    <div className="grid grid-cols-2 grid-rows-2 sm:grid-cols-2 gap-4">
                        <Card>
                          <CardContent className="p-4 text-center">
                            <TooltipHelper content="Custo total para executar este serviço (fixos + variáveis)">
                              <p className="text-sm text-gray-600">Custo Operacional</p>
                            </TooltipHelper>
                            <p className="text-xl font-bold text-blue-600">{formatarMoeda(calcularCustoOperacional)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4 text-center">
                            <TooltipHelper content="Valor do lucro baseado na margem definida">
                              <p className="text-sm text-gray-600">Lucro ({dados.margemLucro}%)</p>
                            </TooltipHelper>
                            <p className="text-xl font-bold text-green-600">{formatarMoeda(lucroReal)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4 text-center">
                            <TooltipHelper content="Valor dos impostos sobre o serviço">
                              <p className="text-sm text-gray-600">Impostos ({impostoPct.toLocaleString('pt-BR')}%)</p>
                            </TooltipHelper>
                            <p className="text-xl font-bold text-red-600">{formatarMoeda(calcularImpostos)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="p-4 text-center">
                            <TooltipHelper content="Preço com a sua margem, antes do desconto">
                              <p className="text-sm text-gray-600">Preço Ideal</p>
                            </TooltipHelper>
                            <p className="text-xl font-bold text-primary">
                              {formatarMoeda(calcularTotalFinal + (dados.desconto || 0))}
                            </p>
                          </CardContent>
                        </Card>
                      </div>
                      
                    {/* Payment and Adjustments */}
                    <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
                      <Card>
                        <CardHeader>
                          <CardTitle>
                            <TooltipHelper content="Como o cliente vai pagar pelo serviço (à vista, parcelado, etc.)">
                              Forma de Pagamento
                            </TooltipHelper>
                          </CardTitle>
                        </CardHeader>
                        <CardContent >
                          <PaymentMethodSelector
                          
                            value={dados.formaPagamento}
                            onChange={(value) => setDados((prev) => ({ ...prev, formaPagamento: value }))}
                            customTerms={dados.condicoesPersonalizadas || ""}
                            onCustomTermsChange={(value) => setDados((prev) => ({ ...prev, condicoesPersonalizadas: value }))}
                          />
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle>Ajustes</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <div className="flex items-center justify-between">
                              <Label htmlFor="margem-ajuste">Margem de lucro</Label>
                              <span className="text-sm font-medium tabular-nums">{dados.margemLucro}%</span>
                            </div>
                            <input
                              id="margem-ajuste"
                              type="range"
                              min={0}
                              max={60}
                              value={Math.min(dados.margemLucro, 60)}
                              onChange={(e) => setDados((prev) => ({ ...prev, margemLucro: Number(e.target.value) }))}
                              className="w-full accent-primary"
                            />
                            <p className="text-xs text-muted-foreground">Arraste e veja o preço mudar na barra do topo.</p>
                          </div>
                          <div>
                            <TooltipHelper content="Valor de desconto a ser aplicado no total final">
                              <Label htmlFor="desconto">Desconto</Label>
                            </TooltipHelper>
                            <CurrencyInput
                              id="desconto"
                              value={dados.desconto}
                              onChange={(newValue) => setDados((prev) => ({ ...prev, desconto: newValue }))}
                            />
                            <p className={`text-xs mt-1 ${preco.prejuizo ? "text-red-500" : "text-muted-foreground"}`}>
                              {preco.prejuizo
                                ? `Com esse desconto o orçamento dá prejuízo. O máximo sem prejuízo é ${formatarMoeda(Math.max(calcularTotalFinal + (dados.desconto || 0) - preco.precoMinimo, 0))}.`
                                : `Você pode descontar até ${formatarMoeda(Math.max(calcularTotalFinal + (dados.desconto || 0) - preco.precoMinimo, 0))} sem ter prejuízo.`}
                            </p>
                          </div>
                          <div>
                            <TooltipHelper content="Valores extras a serem adicionados (urgência, complexidade, etc.)">
                              <Label htmlFor="acrescimos">Acréscimos</Label>
                            </TooltipHelper>
                            <CurrencyInput
                              id="acrescimos"
                              value={dados.acrescimos}
                              onChange={(newValue) => setDados((prev) => ({ ...prev, acrescimos: newValue }))}
                            />
                          </div>
                          <div>
                            <TooltipHelper content="Quanto o concorrente cobra por este mesmo serviço. Opcional: serve para comparar com o seu preço mínimo e ideal.">
                              <Label htmlFor="precoMercado">Preço de mercado (opcional)</Label>
                            </TooltipHelper>
                            <CurrencyInput
                              id="precoMercado"
                              value={dados.precoMercado ?? 0}
                              onChange={(newValue) => setDados((prev) => ({ ...prev, precoMercado: newValue }))}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                  </TabsContent>

{/* boletos 
                  <TabsContent value="boletos" className="space-y-6">
                    <BoletoGenerator
                      valorTotal={calcularTotalFinal}
                      clienteNome={dados.cliente.nome}
                      clienteCpf={dados.cliente.cpf}
                      clienteEndereco={`${dados.cliente.endereco_rua}, ${dados.cliente.endereco_numero} - ${dados.cliente.endereco_cidade}, ${dados.cliente.endereco_estado}`}
                      empresaNome={dados.empresa.nome}
                      empresaCnpj={dados.empresa.cnpj}
                      numeroOrdem={dados.numeroOrdem}
                    />
                  </TabsContent>
*/}
                  <TabsContent value="quote">
                    <OrcamentoDetalhado
                      dados={dados}
                      total={calcularTotalFinal}
                      formatarMoeda={formatarMoeda}
                      gerarPDF={gerarPDF}
                      handleSaveOrcamento={handleSaveOrcamento}
                      salvando={isSaving}
                    />
                    {/* Financial Summary */}
                    <Alert className="mt-6">
                      <TrendingUp className="h-4 w-4" />
                      <AlertDescription>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 text-sm">
                          <div className="flex justify-between">
                            <strong>Custo Operacional:</strong>
                            <span>{formatarMoeda(calcularCustoOperacional)}</span>
                          </div>
                          <div className="flex justify-between">
                            <strong>Lucro Líquido:</strong>
                            <span className="text-green-600">{formatarMoeda(lucroReal)}</span>
                          </div>
                          <div className="flex justify-between">
                            <strong>Margem Real:</strong>
                            <span className={preco.prejuizo ? "text-red-500 font-bold" : ""}>
                              {preco.margemReal.toFixed(1).replace('.', ',')}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <strong>Preço Final:</strong>
                            <span className="text-primary font-bold">{formatarMoeda(calcularTotalFinal)}</span>
                          </div>
                          <div className="flex justify-between">
                            <strong>Impostos ({impostoPct.toLocaleString('pt-BR')}%):</strong>
                            <span>{formatarMoeda(calcularImpostos)}</span>
                          </div>
                          {preco.taxas > 0 && (
                            <div className="flex justify-between">
                              <strong>Taxas da venda:</strong>
                              <span>{formatarMoeda(preco.taxas)}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <strong>Preço Mínimo:</strong>
                            <span>{formatarMoeda(preco.precoMinimo)}</span>
                          </div>
                          <div className="flex justify-between">
                            <strong>Preço Ideal:</strong>
                            <span>{formatarMoeda(calcularTotalFinal + (dados.desconto || 0))}</span>
                          </div>
                          <div className="flex justify-between">
                            <TooltipHelper content="Quanto dá para descontar do preço ideal sem ter prejuízo (lucro zero).">
                              <strong>Desconto Máximo:</strong>
                            </TooltipHelper>
                            <span>{formatarMoeda(Math.max(calcularTotalFinal + (dados.desconto || 0) - preco.precoMinimo, 0))}</span>
                          </div>
                          {(dados.precoMercado ?? 0) > 0 && (
                            <div className="flex justify-between">
                              <strong>Preço de Mercado:</strong>
                              <span>{formatarMoeda(dados.precoMercado!)}</span>
                            </div>
                          )}
                        </div>
                        {(dados.precoMercado ?? 0) > 0 && (
                          <div className={`text-xs mt-2 ${dados.precoMercado! < preco.precoMinimo ? "text-red-500" : "text-muted-foreground"}`}>
                            {dados.precoMercado! < preco.precoMinimo
                              ? `O mercado cobra menos que o seu preço mínimo: não dá para competir só no preço. Mostre o que você entrega a mais ou reduza custos.`
                              : calcularTotalFinal > dados.precoMercado! * 1.2
                                ? `Seu preço está ${Math.round((calcularTotalFinal / dados.precoMercado! - 1) * 100)}% acima do mercado. Se perder vendas por preço, dá para baixar até ${formatarMoeda(Math.max(preco.precoMinimo, dados.precoMercado!))} sem prejuízo.`
                                : calcularTotalFinal < dados.precoMercado!
                                  ? `Seu preço está abaixo do mercado: há espaço para cobrar até ${formatarMoeda(dados.precoMercado!)}.`
                                  : "Seu preço está na faixa do mercado."}
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground mt-2">
                          {maoDeObraHora > 0
                            ? `Mão de obra: ${dados.maoDeObraNome ?? "selecionada"}, ${duracaoProjeto}h × ${formatarMoeda(maoDeObraHora)}/h = ${formatarMoeda(maoDeObraHora * duracaoProjeto)}`
                            : "Nenhuma mão de obra escolhida (aba Custos): o preço não inclui salário."}
                        </div>
                        {preco.prejuizo && (
                          <div className="text-sm text-red-500 font-medium mt-2">
                            Atenção: com esse desconto o orçamento dá prejuízo. Não cobre menos que {formatarMoeda(preco.precoMinimo)}.
                          </div>
                        )}
                        {maoDeObraHora > 0 && dados.custosFixos.some((c) => ehSalario(c.descricao)) && (
                          <div className="text-xs text-amber-500 mt-2">
                            Você tem salário/pró-labore nos Custos Fixos e também escolheu uma Mão de Obra. Se for a mesma pessoa, o salário está sendo cobrado duas vezes.
                          </div>
                        )}
                        {!dados.incluirSalarios && <div className="text-xs text-gray-500 mt-2">*Salários excluídos</div>}
                      </AlertDescription>
                    </Alert>
                  </TabsContent>
            </Tabs>

            

        </div>
      </div>
    </div>

  )
}

export default function ServiceQuoteGenerator() {
  return (
    <DateRangeProvider>
      <ServiceQuoteGeneratorContent />
    </DateRangeProvider>
  );
}
