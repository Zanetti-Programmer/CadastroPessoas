(function () {
    'use strict';

    // ── Helpers de máscara ────────────────────────────────────────────────────
    function mascararTelefone(v) {
        v = (v || '').replace(/\D/g, '').substring(0, 11);
        if (!v.length) return '';
        if (v.length <= 2)  return '(' + v;
        if (v.length <= 6)  return '(' + v.substring(0, 2) + ') ' + v.substring(2);
        if (v.length <= 10) return '(' + v.substring(0, 2) + ') ' + v.substring(2, 6) + '-' + v.substring(6);
        return '(' + v.substring(0, 2) + ') ' + v.substring(2, 7) + '-' + v.substring(7);
    }

    function mascararCpf(v) {
        v = (v || '').replace(/\D/g, '').substring(0, 11);
        if (v.length <= 3) return v;
        if (v.length <= 6) return v.substring(0, 3) + '.' + v.substring(3);
        if (v.length <= 9) return v.substring(0, 3) + '.' + v.substring(3, 6) + '.' + v.substring(6);
        return v.substring(0, 3) + '.' + v.substring(3, 6) + '.' + v.substring(6, 9) + '-' + v.substring(9);
    }

    function mascararCep(v) {
        v = (v || '').replace(/\D/g, '').substring(0, 8);
        if (v.length <= 5) return v;
        return v.substring(0, 5) + '-' + v.substring(5);
    }

    // Valida dígitos verificadores do CPF
    function validarCpf(v) {
        v = (v || '').replace(/\D/g, '');
        if (v.length !== 11 || /^(\d)\1+$/.test(v)) return false;
        var soma = 0, r;
        for (var i = 0; i < 9; i++) soma += parseInt(v[i]) * (10 - i);
        r = (soma * 10) % 11; if (r >= 10) r = 0;
        if (r !== parseInt(v[9])) return false;
        soma = 0;
        for (var i = 0; i < 10; i++) soma += parseInt(v[i]) * (11 - i);
        r = (soma * 10) % 11; if (r >= 10) r = 0;
        return r === parseInt(v[10]);
    }

    // ── Custom bindings de máscara ─────────────────────────────────────────────
    function criarMaskBinding(fn) {
        return {
            init: function (el, acc) {
                var obs = acc();
                if (obs()) { var m = fn(obs()); el.value = m; obs(m); }
                ko.utils.registerEventHandler(el, 'input', function () {
                    var m = fn(el.value); el.value = m; obs(m);
                });
            },
            update: function (el, acc) {
                var v = fn(ko.unwrap(acc()) || '');
                if (el.value !== v) el.value = v;
            }
        };
    }
    ko.bindingHandlers.phoneMask = criarMaskBinding(mascararTelefone);
    ko.bindingHandlers.cpfMask   = criarMaskBinding(mascararCpf);
    ko.bindingHandlers.cepMask   = criarMaskBinding(mascararCep);

    // ── Toast ──────────────────────────────────────────────────────────────────
    function toast(msg, tipo) {
        tipo = tipo || 'success';
        var id = 'toast-' + Date.now();
        var icone = tipo === 'success' ? '✓' : tipo === 'warning' ? '⚠' : '✕';
        var html = '<div id="' + id + '" class="toast align-items-center text-bg-' + tipo + ' border-0" role="alert">' +
            '<div class="d-flex"><div class="toast-body fw-medium">' + icone + '&nbsp;&nbsp;' + msg + '</div>' +
            '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div></div>';
        var c = document.getElementById('toastContainer');
        c.insertAdjacentHTML('beforeend', html);
        var el = document.getElementById(id);
        new bootstrap.Toast(el, { delay: 3500 }).show();
        el.addEventListener('hidden.bs.toast', function () { el.remove(); });
    }

    // ── ViewModel ─────────────────────────────────────────────────────────────
    function PessoasViewModel() {
        var self = this;

        // Estado geral
        self.pessoas          = ko.observableArray([]);
        self.carregando       = ko.observable(true);
        self.salvando         = ko.observable(false);
        self.buscandoCep      = ko.observable(false);
        self.exibirFormulario = ko.observable(false);
        self.termoBusca       = ko.observable('');
        self.pessoaSelecionada = ko.observable(null);

        // Paginação
        self.paginaAtual    = ko.observable(1);
        self.itensPorPagina = ko.observable(10);

        // Ordenação
        self.sortCampo = ko.observable('nome');
        self.sortAsc   = ko.observable(true);

        // Formulário
        self.form = {
            id: ko.observable(null),
            nome: ko.observable(''), email: ko.observable(''),
            dataNascimento: ko.observable(''), cpf: ko.observable(''),
            telefone: ko.observable(''),
            cep: ko.observable(''), logradouro: ko.observable(''),
            numero: ko.observable(''), complemento: ko.observable(''),
            bairro: ko.observable(''), cidade: ko.observable(''), uf: ko.observable(''),
            observacoes: ko.observable('')
        };

        self.erros = {
            nome: ko.observable(''), email: ko.observable(''),
            dataNascimento: ko.observable(''), cpf: ko.observable('')
        };

        // Valores originais para detectar modificações
        self._original = {};

        // ── Computados ────────────────────────────────────────────────────────
        self.tituloFormulario = ko.computed(function () {
            return self.form.id() ? 'Editar Pessoa' : 'Nova Pessoa';
        });

        self.idadePreview = ko.computed(function () {
            var d = self.form.dataNascimento();
            if (!d) return '';
            var idade = self.calcularIdade(d);
            return (!isNaN(idade) && idade >= 0 && idade <= 150) ? idade + ' anos' : '';
        });

        self.emailStatus = ko.computed(function () {
            var v = self.form.email();
            if (!v) return '';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'valido' : 'invalido';
        });

        self.cpfStatus = ko.computed(function () {
            var v = self.form.cpf();
            if (!v) return '';
            return validarCpf(v) ? 'valido' : 'invalido';
        });

        // Detecta se o formulário foi modificado
        self.formSujo = ko.computed(function () {
            if (!self.form.id()) {
                return !!(self.form.nome() || self.form.email() || self.form.dataNascimento());
            }
            return self.form.nome()           !== (self._original.nome           || '') ||
                   self.form.email()          !== (self._original.email          || '') ||
                   self.form.dataNascimento() !== (self._original.dataNascimento || '') ||
                   self.form.cpf()            !== (self._original.cpf            || '') ||
                   self.form.telefone()       !== (self._original.telefone       || '');
        });

        // Filtro → ordenação → paginação
        var pessoasOrdenadas = ko.computed(function () {
            var termo = (self.termoBusca() || '').toLowerCase().trim();
            var lista = termo
                ? self.pessoas().filter(function (p) {
                    return p.nome.toLowerCase().includes(termo) || p.email.toLowerCase().includes(termo);
                })
                : self.pessoas().slice();

            var campo = self.sortCampo(), asc = self.sortAsc();
            lista.sort(function (a, b) {
                var va = (a[campo] || '').toString().toLowerCase();
                var vb = (b[campo] || '').toString().toLowerCase();
                if (campo === 'dataNascimento') { va = a[campo] || ''; vb = b[campo] || ''; }
                return asc ? va.localeCompare(vb) : vb.localeCompare(va);
            });
            return lista;
        });

        // Reset page when search or sort changes
        self.termoBusca.subscribe(function () { self.paginaAtual(1); });
        self.sortCampo.subscribe(function () { self.paginaAtual(1); });

        self.totalRegistros = ko.computed(function () { return pessoasOrdenadas().length; });
        self.totalPaginas   = ko.computed(function () {
            return Math.max(1, Math.ceil(self.totalRegistros() / self.itensPorPagina()));
        });

        self.pessoasPaginadas = ko.computed(function () {
            var inicio = (self.paginaAtual() - 1) * self.itensPorPagina();
            return pessoasOrdenadas().slice(inicio, inicio + self.itensPorPagina());
        });

        self.paginas = ko.computed(function () {
            var lista = [], total = self.totalPaginas(), atual = self.paginaAtual();
            var inicio = Math.max(1, atual - 2), fim = Math.min(total, atual + 2);
            for (var i = inicio; i <= fim; i++) lista.push(i);
            return lista;
        });

        // ── Utilitários ──────────────────────────────────────────────────────
        self.formatarTelefone = function (v) { return mascararTelefone(v) || '—'; };
        self.formatarCpf      = function (v) { return mascararCpf(v) || '—'; };
        self.formatarCep      = function (v) { return mascararCep(v) || '—'; };

        self.formatarData = function (valor) {
            if (!valor) return '';
            return new Date(valor.substring(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR');
        };

        self.calcularIdade = function (v) {
            if (!v) return NaN;
            var hoje = new Date(), nasc = new Date(v.substring(0, 10) + 'T00:00:00');
            var idade = hoje.getFullYear() - nasc.getFullYear();
            var m = hoje.getMonth() - nasc.getMonth();
            if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
            return idade;
        };

        // Ícone de ordenação para cabeçalho da tabela
        self.iconeSort = function (campo) {
            if (self.sortCampo() !== campo) return ' ⇅';
            return self.sortAsc() ? ' ▲' : ' ▼';
        };

        self.ordenarPor = function (campo) {
            if (self.sortCampo() === campo) self.sortAsc(!self.sortAsc());
            else { self.sortCampo(campo); self.sortAsc(true); }
        };

        // Paginação
        self.irParaPagina    = function (p) { if (p >= 1 && p <= self.totalPaginas()) self.paginaAtual(p); };
        self.paginaAnterior  = function () { self.irParaPagina(self.paginaAtual() - 1); };
        self.proximaPagina   = function () { self.irParaPagina(self.paginaAtual() + 1); };

        // ── Validação ────────────────────────────────────────────────────────
        self.validarForm = function () {
            self.erros.nome(''); self.erros.email('');
            self.erros.dataNascimento(''); self.erros.cpf('');
            var ok = true;

            if (!self.form.nome() || self.form.nome().trim().length < 2) {
                self.erros.nome('Nome deve ter pelo menos 2 caracteres.'); ok = false;
            }
            if (self.emailStatus() !== 'valido') {
                self.erros.email('Informe um e-mail válido.'); ok = false;
            }
            if (!self.form.dataNascimento()) {
                self.erros.dataNascimento('Data de nascimento é obrigatória.'); ok = false;
            } else if (self.calcularIdade(self.form.dataNascimento()) < 18) {
                self.erros.dataNascimento('A pessoa deve ter pelo menos 18 anos.'); ok = false;
            }
            if (self.form.cpf() && self.cpfStatus() !== 'valido') {
                self.erros.cpf('CPF inválido.'); ok = false;
            }
            return ok;
        };

        // ── CRUD ─────────────────────────────────────────────────────────────
        self.carregar = function () {
            self.carregando(true);
            fetch('/api/pessoas')
                .then(function (r) { return r.json(); })
                .then(function (d) { self.pessoas(d); self.carregando(false); })
                .catch(function () { toast('Erro ao carregar os dados.', 'danger'); self.carregando(false); });
        };

        self.novoCadastro = function () {
            self.limparForm();
            self.exibirFormulario(true);
            window.scrollTo(0, 0);
        };

        self.editar = function (pessoa) {
            self.form.id(pessoa.id);
            self.form.nome(pessoa.nome);
            self.form.email(pessoa.email);
            self.form.dataNascimento(pessoa.dataNascimento ? pessoa.dataNascimento.substring(0, 10) : '');
            self.form.cpf(mascararCpf(pessoa.cpf || ''));
            self.form.telefone(mascararTelefone(pessoa.telefone || ''));
            self.form.cep(mascararCep(pessoa.cep || ''));
            self.form.logradouro(pessoa.logradouro || '');
            self.form.numero(pessoa.numero || '');
            self.form.complemento(pessoa.complemento || '');
            self.form.bairro(pessoa.bairro || '');
            self.form.cidade(pessoa.cidade || '');
            self.form.uf(pessoa.uf || '');
            self.form.observacoes(pessoa.observacoes || '');
            self.erros.nome(''); self.erros.email('');
            self.erros.dataNascimento(''); self.erros.cpf('');
            // Salva estado original para dirty-check
            self._original = {
                nome: pessoa.nome, email: pessoa.email,
                dataNascimento: pessoa.dataNascimento ? pessoa.dataNascimento.substring(0, 10) : '',
                cpf: mascararCpf(pessoa.cpf || ''), telefone: mascararTelefone(pessoa.telefone || '')
            };
            self.exibirFormulario(true);
            window.scrollTo(0, 0);
        };

        self.salvar = function () {
            if (!self.validarForm()) return;
            var id = self.form.id();
            var payload = {
                id: id || 0,
                nome: self.form.nome(), email: self.form.email(),
                dataNascimento: self.form.dataNascimento(),
                cpf: self.form.cpf() || null,
                telefone: self.form.telefone() || null,
                cep: self.form.cep() || null, logradouro: self.form.logradouro() || null,
                numero: self.form.numero() || null, complemento: self.form.complemento() || null,
                bairro: self.form.bairro() || null, cidade: self.form.cidade() || null,
                uf: self.form.uf() || null, observacoes: self.form.observacoes() || null
            };
            self.salvando(true);
            fetch(id ? '/api/pessoas/' + id : '/api/pessoas', {
                method: id ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(function (r) { if (!r.ok) return r.json().then(function (e) { throw e; }); })
            .then(function () {
                toast(id ? 'Pessoa atualizada com sucesso!' : 'Pessoa cadastrada com sucesso!', 'success');
                self.exibirFormulario(false);
                self.limparForm();
                self.carregar();
            })
            .catch(function (e) { toast((e && e.erro) ? e.erro : 'Erro ao salvar.', 'danger'); })
            .finally(function () { self.salvando(false); });
        };

        self.excluir = function (pessoa) {
            if (!confirm('Deseja excluir "' + pessoa.nome + '"?\nEsta ação não pode ser desfeita.')) return;
            fetch('/api/pessoas/' + pessoa.id, { method: 'DELETE' })
                .then(function (r) { if (!r.ok) throw new Error(); })
                .then(function () { toast('Pessoa excluída.', 'warning'); self.carregar(); })
                .catch(function () { toast('Erro ao excluir. Tente novamente.', 'danger'); });
        };

        self.cancelar = function () {
            if (self.formSujo() && !confirm('Há alterações não salvas. Deseja descartar?')) return;
            self.exibirFormulario(false);
            self.limparForm();
        };

        self.limparForm = function () {
            Object.keys(self.form).forEach(function (k) { self.form[k](null === self.form[k]() ? null : ''); });
            self.form.id(null);
            self.erros.nome(''); self.erros.email('');
            self.erros.dataNascimento(''); self.erros.cpf('');
            self._original = {};
        };

        // ── Busca de CEP ─────────────────────────────────────────────────────
        self.buscarCep = function () {
            var cep = (self.form.cep() || '').replace(/\D/g, '');
            if (cep.length !== 8) { toast('Digite um CEP com 8 dígitos.', 'warning'); return; }
            self.buscandoCep(true);
            fetch('https://viacep.com.br/ws/' + cep + '/json/')
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d.erro) { toast('CEP não encontrado.', 'warning'); return; }
                    self.form.logradouro(d.logradouro || '');
                    self.form.bairro(d.bairro || '');
                    self.form.cidade(d.localidade || '');
                    self.form.uf(d.uf || '');
                    toast('Endereço preenchido!', 'success');
                })
                .catch(function () { toast('Erro ao consultar o CEP.', 'danger'); })
                .finally(function () { self.buscandoCep(false); });
        };

        // ── Modal de detalhes ────────────────────────────────────────────────
        self.verDetalhes = function (pessoa) {
            self.pessoaSelecionada(pessoa);
            new bootstrap.Modal(document.getElementById('modalDetalhes')).show();
        };

        self.editarDaModal = function () {
            bootstrap.Modal.getInstance(document.getElementById('modalDetalhes')).hide();
            self.editar(self.pessoaSelecionada());
        };

        self.excluirDaModal = function () {
            bootstrap.Modal.getInstance(document.getElementById('modalDetalhes')).hide();
            self.excluir(self.pessoaSelecionada());
        };

        self.carregar();
    }

    ko.applyBindings(new PessoasViewModel(), document.getElementById('app'));
}());
