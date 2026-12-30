import React from 'react';
import { Link } from 'react-router-dom';
import logo from '/assets/img/logoProjeto.png';
import './legal.css';

function LegalShell({ title, updated, children }) {
  return (
    <div className="legal-page">
      <header className="legal-top">
        <Link to="/">
          <img src={logo} alt="Futurize" />
        </Link>
        <span>Atualizado em {updated}</span>
      </header>
      <main className="legal-card">
        <h1>{title}</h1>
        {children}
      </main>
      <footer className="legal-foot">
        <Link to="/">Voltar para a página inicial</Link>
        <span>·</span>
        <Link to="/privacidade">Política de Privacidade</Link>
        <span>·</span>
        <Link to="/termos">Termos de Uso</Link>
      </footer>
    </div>
  );
}

export function Privacidade() {
  return (
    <LegalShell title="Política de Privacidade" updated="30 de dezembro de 2026">
      <p>
        Esta Política descreve como o Futurize trata dados pessoais para operar a
        gestão de projetos acadêmicos com quadro Kanban, em conformidade com a Lei
        nº 13.709/2018 (LGPD).
      </p>

      <h2>1. Quais dados coletamos</h2>
      <ul>
        <li><strong>Conta:</strong> nome, e-mail e senha (armazenada com hash criptográfico, nunca em texto puro).</li>
        <li><strong>Conteúdo:</strong> projetos, tarefas, alocações, responsáveis, prazos e descrições que você cria.</li>
        <li><strong>Preferências:</strong> tema claro/escuro e estado do menu, salvos apenas no seu navegador.</li>
        <li><strong>Logs técnicos:</strong> endereço IP, navegador e registros de acesso gerados pela infraestrutura (Vercel/Neon) para segurança e operação.</li>
      </ul>
      <p>Não coletamos dados sensíveis (saúde, biometria etc.), dados de pagamento nem cookies de publicidade/analytics.</p>

      <h2>2. Para que usamos cada dado</h2>
      <ul>
        <li>Nome e e-mail: identificar sua conta, exibir você como responsável/membro a colegas do projeto e permitir seu acesso.</li>
        <li>Senha: autenticar seu acesso (base: execução do serviço contratado, art. 7º, V).</li>
        <li>Projetos e tarefas: prestar o serviço de organização e colaboração (art. 7º, V).</li>
        <li>Logs: segurança, prevenção de abuso e diagnóstico (legítimo interesse, art. 7º, IX).</li>
      </ul>

      <h2>3. Compartilhamento</h2>
      <p>
        Seus dados não são vendidos. São compartilhados apenas com: (a) outros membros
        alocados nos seus projetos (nome e tarefas); (b) operadores de infraestrutura —
        <strong> Vercel</strong> (hospedagem), <strong>Neon</strong> (banco de dados) — que tratam dados
        em servidores fora do Brasil (Estados Unidos), transferência internacional
        operacionalizada por esses fornecedores; e (c) autoridades, quando exigido por lei.
      </p>

      <h2>4. Retenção e exclusão</h2>
      <p>
        Mantemos seus dados enquanto sua conta estiver ativa. Ao excluir a conta em
        Configurações → Zona de perigo, removemos seu usuário e suas alocações e
        desvinculamos você de projetos e tarefas. Cópias de segurança e logs técnicos
        podem persistir por prazo limitado dos fornecedores até a expiração automática.
      </p>

      <h2>5. Seus direitos (art. 18)</h2>
      <p>Você pode, a qualquer momento, dentro da plataforma (Configurações):</p>
      <ul>
        <li>confirmar se tratamos dados seus e acessar/exportar todos eles em JSON;</li>
        <li>corrigir nome e e-mail;</li>
        <li>solicitar anonimização, bloqueio ou eliminação (excluir a conta);</li>
        <li>obter informação sobre compartilhamentos (esta Política).</li>
      </ul>
      <p>
        Para outras solicitações, utilize o canal indicado no rodapé do
        aplicativo. Responderemos no prazo legal (art. 19): imediato em formato
        simplificado ou em até 15 dias em declaração completa.
      </p>

      <h2>6. Segurança</h2>
      <p>
        Aplicamos hash nas senhas, sessões com token assinado e expiração, autorização
        por projeto/usuário, limite de tentativas de login, conexões criptografadas
        (HTTPS/TLS) e acesso ao banco apenas pelo servidor da aplicação.
      </p>

      <h2>7. Crianças e adolescentes</h2>
      <p>
        O serviço é voltado a contextos acadêmicos. Se você tiver menos de 18 anos,
        utilize a plataforma com ciência de seu responsável. Não coletamos
        intencionalmente dados de crianças sem consentimento específico dos pais
        (art. 14); se identificar tal caso, entre em contato para remoção.
      </p>

      <h2>8. Cookies e armazenamento local</h2>
      <p>
        Não utilizamos cookies de rastreamento, publicidade ou analytics. Guardamos
        no seu navegador apenas: (a) sua sessão de login — essencial para acesso e
        segurança; e (b) com o seu consentimento, preferências como tema claro/escuro
        e estado do menu (nossos “cookies” de preferência são, tecnicamente, itens de
        armazenamento local equivalentes). Ao abrir a plataforma, apresentamos um
        aviso para você aceitar tudo, limitar-se ao essencial ou personalizar; você
        pode revisar a escolha a qualquer momento em Configurações → Privacidade e
        cookies. Recusar as preferências apenas impede salvar tema/menu — o serviço
        continua funcionando.
      </p>

      <h2>9. Alterações</h2>
      <p>
        Podemos atualizar esta Política; a versão vigente estará sempre nesta página,
        com a data de atualização no topo.
      </p>
    </LegalShell>
  );
}

export function Termos() {
  return (
    <LegalShell title="Termos de Uso" updated="30 de dezembro de 2026">
      <h2>1. Objeto</h2>
      <p>
        O Futurize é uma ferramenta de gestão de projetos acadêmicos com quadro
        Kanban: criação de projetos, tarefas, alocações de equipe e acompanhamento
        de prazos. O uso pressupõe a leitura desta Política e da Política de
        Privacidade.
      </p>

      <h2>2. Conta e acesso</h2>
      <ul>
        <li>Você é responsável por manter a confidencialidade da sua senha e das atividades realizadas na sua conta.</li>
        <li>As informações de cadastro devem ser verdadeiras; o e-mail é o identificador da conta.</li>
        <li>Podemos suspender contas em caso de abuso, fraude ou uso ilícito.</li>
      </ul>

      <h2>3. Conteúdo publicado por você</h2>
      <p>
        Projetos, tarefas e descrições são de sua responsabilidade. Não insira dados
        pessoais sensíveis nem informações de terceiros sem autorização. Você mantém
        a titularidade do conteúdo, concedendo ao Futurize licença limitada para
        armazená-lo e exibi-lo aos membros dos seus projetos.
      </p>

      <h2>4. Uso aceitável</h2>
      <ul>
        <li>Não tente acessar contas, projetos ou dados de outros usuários sem autorização.</li>
        <li>Não realize engenharia reversa, scraping abusivo ou sobrecarga da infraestrutura.</li>
        <li>Não utilize a plataforma para fins ilícitos.</li>
      </ul>

      <h2>5. Disponibilidade</h2>
      <p>
        O serviço é fornecido “no estado em que se encontra”, podendo sofrer
        interrupções para manutenção. Não garantimos disponibilidade contínua nem
        realizamos backup individual além do exportável pelo usuário em Configurações.
      </p>

      <h2>6. Encerramento</h2>
      <p>
        Você pode excluir sua conta a qualquer momento em Configurações → Zona de
        perigo. Podemos encerrar contas que violem estes Termos.
      </p>

      <h2>7. Foro</h2>
      <p>
        Estes Termos são regidos pelas leis brasileiras; fica eleito o foro do domicílio
        do usuário para dirimir disputas, ressalvada a competência legal aplicável.
      </p>
    </LegalShell>
  );
}
