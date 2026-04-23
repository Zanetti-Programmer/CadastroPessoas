(function () {
    'use strict';

    function PessoasViewModel() {
        var self = this;

        // ── Estado ─────────────────────────────────────────────────────────────
        self.pessoas        = ko.observableArray([]);
        self.carregando     = ko.observable(true);
        self.salvando       = ko.observable(false);
        self.exibirFormulario = ko.observable(false);
        self.erro           = ko.observable('');
        self.termoBusca     = ko.observable('');

        // ── Formulário ─────────────────────────────────────────────────────────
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

        // ── Utilitários ────────────────────────────────────────────────────────
        self.formatarData = function (valor) {
            if (!valor) return '';
            var d = new Date(valor.substring(0, 10) + 'T00:00:00');
            return d.toLocaleDateString('pt-BR');
        };

        self.calcularIdade = function (dataNascimento) {
            var hoje = new Date();
            var nasc = new Date(dataNascimento.substring(0, 10) + 'T00:00:00');
            var idade = hoje.getFullYear() - nasc.getFullYear();
            var m = hoje.getMonth() - nasc.getMonth();
            if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
            return idade;
        };

        // ── Validação (client-side, espelha as regras do servidor) ─────────────
        self.validarForm = function () {
            self.erros.nome('');
            self.erros.email('');
            self.erros.dataNascimento('');

            var ok = true;

            if (!self.form.nome() || self.form.nome().trim().length < 2) {
                self.erros.nome('Nome deve ter pelo menos 2 caracteres.');
                ok = false;
            }

            var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!self.form.email() || !emailRegex.test(self.form.email())) {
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

        // ── Operações CRUD ─────────────────────────────────────────────────────
        self.carregar = function () {
            self.carregando(true);
            fetch('/api/pessoas')
                .then(function (r) { return r.json(); })
                .then(function (dados) {
                    self.pessoas(dados);
                    self.carregando(false);
                })
                .catch(function () {
                    self.erro('Erro ao carregar os dados. Verifique a conexão.');
                    self.carregando(false);
                });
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
            // A API retorna datas como "1990-06-15T00:00:00" — pegamos só os 10 primeiros chars
            self.form.dataNascimento(pessoa.dataNascimento
                ? pessoa.dataNascimento.substring(0, 10)
                : '');
            self.form.telefone(pessoa.telefone || '');
            self.form.observacoes(pessoa.observacoes || '');
            self.erros.nome('');
            self.erros.email('');
            self.erros.dataNascimento('');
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

            fetch(url, {
                method:  method,
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify(payload)
            })
            .then(function (r) {
                if (!r.ok) {
                    return r.json().then(function (e) { throw e; });
                }
            })
            .then(function () {
                self.exibirFormulario(false);
                self.limparForm();
                self.carregar();
            })
            .catch(function (e) {
                self.erro((e && e.erro) ? e.erro : 'Ocorreu um erro ao salvar. Tente novamente.');
            })
            .finally(function () {
                self.salvando(false);
            });
        };

        self.excluir = function (pessoa) {
            if (!confirm('Deseja excluir "' + pessoa.nome + '"? Esta ação não pode ser desfeita.')) return;

            fetch('/api/pessoas/' + pessoa.id, { method: 'DELETE' })
                .then(function (r) {
                    if (!r.ok) throw new Error();
                    self.carregar();
                })
                .catch(function () {
                    self.erro('Erro ao excluir a pessoa. Tente novamente.');
                });
        };

        self.cancelar = function () {
            self.exibirFormulario(false);
            self.limparForm();
            self.erro('');
        };

        self.limparForm = function () {
            self.form.id(null);
            self.form.nome('');
            self.form.email('');
            self.form.dataNascimento('');
            self.form.telefone('');
            self.form.observacoes('');
            self.erros.nome('');
            self.erros.email('');
            self.erros.dataNascimento('');
        };

        // Carrega ao iniciar
        self.carregar();
    }

    ko.applyBindings(new PessoasViewModel(), document.getElementById('app'));
}());
