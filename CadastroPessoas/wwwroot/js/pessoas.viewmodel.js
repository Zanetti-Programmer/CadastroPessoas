(function () {
    'use strict';

    // ── Máscara de telefone ────────────────────────────────────────────────────
    function mascararTelefone(valor) {
        var v = (valor || '').replace(/\D/g, '').substring(0, 11);
        if (v.length === 0) return '';
        if (v.length <= 2)  return '(' + v;
        if (v.length <= 6)  return '(' + v.substring(0, 2) + ') ' + v.substring(2);
        if (v.length <= 10) return '(' + v.substring(0, 2) + ') ' + v.substring(2, 6) + '-' + v.substring(6);
        return '(' + v.substring(0, 2) + ') ' + v.substring(2, 7) + '-' + v.substring(7);
    }

    ko.bindingHandlers.phoneMask = {
        init: function (element, valueAccessor) {
            var obs = valueAccessor();
            if (obs()) { var m = mascararTelefone(obs()); element.value = m; obs(m); }
            ko.utils.registerEventHandler(element, 'input', function () {
                var m = mascararTelefone(element.value);
                element.value = m;
                obs(m);
            });
        },
        update: function (element, valueAccessor) {
            var v = ko.unwrap(valueAccessor()) || '';
            var m = mascararTelefone(v);
            if (element.value !== m) element.value = m;
        }
    };

    // ── ViewModel ──────────────────────────────────────────────────────────────
    function PessoasViewModel() {
        var self = this;

        // Estado
        self.pessoas          = ko.observableArray([]);
        self.carregando       = ko.observable(true);
        self.salvando         = ko.observable(false);
        self.exibirFormulario = ko.observable(false);
        self.erro             = ko.observable('');
        self.termoBusca       = ko.observable('');
        self.pessoaSelecionada = ko.observable(null);

        // Formulário
        self.form = {
            id:             ko.observable(null),
            nome:           ko.observable(''),
            email:          ko.observable(''),
            dataNascimento: ko.observable(''),
            telefone:       ko.observable(''),
            observacoes:    ko.observable('')
        };

        self.erros = {
            nome:           ko.observable(''),
            email:          ko.observable(''),
            dataNascimento: ko.observable('')
        };

        // ── Computados ─────────────────────────────────────────────────────────
        self.tituloFormulario = ko.computed(function () {
            return self.form.id() ? 'Editar Pessoa' : 'Nova Pessoa';
        });

        self.pessoasFiltradas = ko.computed(function () {
            var termo = (self.termoBusca() || '').toLowerCase().trim();
            if (!termo) return self.pessoas();
            return self.pessoas().filter(function (p) {
                return p.nome.toLowerCase().includes(termo)
                    || p.email.toLowerCase().includes(termo);
            });
        });

        // Preview de idade no formulário (atualiza em tempo real)
        self.idadePreview = ko.computed(function () {
            var data = self.form.dataNascimento();
            if (!data) return '';
            var idade = self.calcularIdade(data);
            if (isNaN(idade) || idade < 0 || idade > 150) return '';
            return idade + ' anos';
        });

        // Estado visual do campo email ('' | 'valido' | 'invalido')
        self.emailStatus = ko.computed(function () {
            var v = self.form.email();
            if (!v) return '';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'valido' : 'invalido';
        });

        // ── Utilitários ────────────────────────────────────────────────────────
        self.formatarTelefone = function (valor) {
            return mascararTelefone(valor) || '—';
        };

        self.formatarData = function (valor) {
            if (!valor) return '';
            var d = new Date(valor.substring(0, 10) + 'T00:00:00');
            return d.toLocaleDateString('pt-BR');
        };

        self.calcularIdade = function (dataNascimento) {
            if (!dataNascimento) return NaN;
            var hoje = new Date();
            var nasc = new Date(dataNascimento.substring(0, 10) + 'T00:00:00');
            var idade = hoje.getFullYear() - nasc.getFullYear();
            var m = hoje.getMonth() - nasc.getMonth();
            if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
            return idade;
        };

        // ── Validação client-side ──────────────────────────────────────────────
        self.validarForm = function () {
            self.erros.nome('');
            self.erros.email('');
            self.erros.dataNascimento('');
            var ok = true;

            if (!self.form.nome() || self.form.nome().trim().length < 2) {
                self.erros.nome('Nome deve ter pelo menos 2 caracteres.');
                ok = false;
            }

            if (self.emailStatus() !== 'valido') {
                self.erros.email('Informe um e-mail válido.');
                ok = false;
            }

            if (!self.form.dataNascimento()) {
                self.erros.dataNascimento('Data de nascimento é obrigatória.');
                ok = false;
            } else if (self.calcularIdade(self.form.dataNascimento()) < 18) {
                self.erros.dataNascimento('A pessoa deve ter pelo menos 18 anos.');
                ok = false;
            }

            return ok;
        };

        // ── CRUD ───────────────────────────────────────────────────────────────
        self.carregar = function () {
            self.carregando(true);
            fetch('/api/pessoas')
                .then(function (r) { return r.json(); })
                .then(function (dados) { self.pessoas(dados); self.carregando(false); })
                .catch(function () { self.erro('Erro ao carregar os dados.'); self.carregando(false); });
        };

        self.novoCadastro = function () {
            self.limparForm();
            self.exibirFormulario(true);
            self.erro('');
            window.scrollTo(0, 0);
        };

        self.editar = function (pessoa) {
            self.form.id(pessoa.id);
            self.form.nome(pessoa.nome);
            self.form.email(pessoa.email);
            self.form.dataNascimento(pessoa.dataNascimento ? pessoa.dataNascimento.substring(0, 10) : '');
            self.form.telefone(mascararTelefone(pessoa.telefone || ''));
            self.form.observacoes(pessoa.observacoes || '');
            self.erros.nome(''); self.erros.email(''); self.erros.dataNascimento('');
            self.exibirFormulario(true);
            self.erro('');
            window.scrollTo(0, 0);
        };

        self.salvar = function () {
            if (!self.validarForm()) return;

            var id     = self.form.id();
            var url    = id ? '/api/pessoas/' + id : '/api/pessoas';
            var method = id ? 'PUT' : 'POST';

            var payload = {
                id:             id || 0,
                nome:           self.form.nome(),
                email:          self.form.email(),
                dataNascimento: self.form.dataNascimento(),
                telefone:       self.form.telefone() || null,
                observacoes:    self.form.observacoes() || null
            };

            self.salvando(true);
            self.erro('');

            fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
                .then(function (r) { if (!r.ok) return r.json().then(function (e) { throw e; }); })
                .then(function () { self.exibirFormulario(false); self.limparForm(); self.carregar(); })
                .catch(function (e) { self.erro((e && e.erro) ? e.erro : 'Erro ao salvar. Tente novamente.'); })
                .finally(function () { self.salvando(false); });
        };

        self.excluir = function (pessoa) {
            if (!confirm('Deseja excluir "' + pessoa.nome + '"?\nEsta ação não pode ser desfeita.')) return;
            fetch('/api/pessoas/' + pessoa.id, { method: 'DELETE' })
                .then(function (r) { if (!r.ok) throw new Error(); self.carregar(); })
                .catch(function () { self.erro('Erro ao excluir. Tente novamente.'); });
        };

        self.cancelar = function () { self.exibirFormulario(false); self.limparForm(); self.erro(''); };

        self.limparForm = function () {
            self.form.id(null); self.form.nome(''); self.form.email('');
            self.form.dataNascimento(''); self.form.telefone(''); self.form.observacoes('');
            self.erros.nome(''); self.erros.email(''); self.erros.dataNascimento('');
        };

        // ── Modal de detalhes ─────────────────────────────────────────────────
        self.verDetalhes = function (pessoa) {
            self.pessoaSelecionada(pessoa);
            new bootstrap.Modal(document.getElementById('modalDetalhes')).show();
        };

        self.editarDaModal = function () {
            var modalEl = document.getElementById('modalDetalhes');
            bootstrap.Modal.getInstance(modalEl).hide();
            self.editar(self.pessoaSelecionada());
        };

        self.excluirDaModal = function () {
            var modalEl = document.getElementById('modalDetalhes');
            bootstrap.Modal.getInstance(modalEl).hide();
            self.excluir(self.pessoaSelecionada());
        };

        self.carregar();
    }

    ko.applyBindings(new PessoasViewModel(), document.getElementById('app'));
}());
